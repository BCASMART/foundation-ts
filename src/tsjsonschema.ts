import { INT_MAX, INT_MIN, INT8_MAX, INT8_MIN, INT16_MAX, INT16_MIN, INT32_MAX, INT32_MIN, Nullable, TSContinentSet, TSCountrySet, TSCurrencySet, TSDictionary, TSLanguageSet, UINT_MAX, UINT8_MAX, UINT16_MAX, UINT32_MAX } from "./types";

// core imports
import { $isarray, $isobject, $issafekey, $isstring, $ok, $value } from "./core";

// other foundation imports
import { $ascii } from "./strings";
import { TSDocumentFormats } from "./tsgeometry";
import { TSCase, TSLeafOptionalNode, TSNode, TSParser, TSParserDescription } from "./tsparser";

/**
 * JSON Schema (draft 2020-12, the dialect of OpenAPI 3.1) of the values a TSParser accepts or produces.
 * 
 * The schema describes the canonical form of the values:
 *  - the mandatory items of an object are its required properties, the default values are given as default,
 *    the enumerations as enum, the arrays sizes as minItems/maxItems, an object accepting unchecked items 
 *    has additionalProperties set to true (false otherwise), a dictionary is an object with additionalProperties
 *    and propertyNames
 *  - the properties of an object are its canonical keys (after its _keysCase conversion). The aliases and the 
 *    keys case are only given in the description. With the output option, the properties are the output 
 *    aliases and the enumerations exported as enums give their tags
 *  - the parser is more permissive than the schema for the case insensitive codes (country, currency...), 
 *    the other forms of the countries (alpha-3 and numeric codes), the booleans and numbers given as strings...
 *  - a specific checker or transformer cannot be described: the schema of the base type is given, with a 
 *    note in its description
 *  - the repeated sub-schemas are always factorized in the $defs of the root schema (see TSJSONSchemaFactorizationOptions)
 */
export interface TSJSONSchemaOptions extends TSJSONSchemaFactorizationOptions {
    output?:boolean | null ;            // describes the encoded values (eg. responses) instead of the accepted ones (eg. requests)
    context?:'url' | 'json' | null ;    // 'url' for the query and path parameters (data in base64url). Default is 'json'
    schemaURI?:boolean | null ;         // adds the $schema of JSON Schema 2020-12 to the root schema
}

/**
 * The factorization of the schemas ($defs of $jsonSchema(), components/schemas of $openAPIDocument()):
 *  - an enumeration or an object with properties which occurs at least refThreshold times is defined once
 *    and referenced with $ref. Its sub-schemas are counted once in a shared schema. The simple leaves 
 *    (eg. { type:'string' }, an integer with its bounds), the arrays and the dictionaries are never shared,
 *    but their items, keys and values can be
 *  - the schemas of the built-in code types (TSContinent, TSCountry, TSCurrency, TSDocumentFormat, TSLanguage)
 *    and of the named types (schemas option) are always shared, even for one occurrence
 *  - the schemas are compared without their annotations (description, default, examples...): an annotation
 *    given by all the occurrences goes in the shared schema with its most frequent value, the other values
 *    and the annotations missing in some occurrences stay beside the $ref
 *  - a built-in type schema always has the description of its encoded values. Its input usages, which have a more
 *    permissive description (eg. case insensitive), reference an input schema (eg. TSCountryInput) which only 
 *    gives this description beside a $ref to the built-in type schema
 *  - the names are the given ones (schemas option), the built-in types ones, or the PascalCase of the property 
 *    or parameter name (eg. 'legalForm' -> 'LegalForm'). The items of an array and the values of a dictionary take
 *    the English singular of the name ('addresses' -> 'Address', 'statuses' -> 'Status', 'people' -> 'Person'), 
 *    or an 'Item' / 'Value' suffix when there is none (eg. 'data' -> 'DataItem').
 *    With $openAPIDocument(), the shared root schemas (body, response) take the singular of the resource of the
 *    path, which is its last static segment ('/v1/companies/{id}' -> 'Company'), a query adding a 'Query' suffix.
 *    Without resource, a root schema is named after the operationId (or the method and the path) with a 'Body', 
 *    'Response' or 'Query' suffix. The generic properties (genericProperties option, TSDefaultGenericProperties
 *    by default: items, data, results, records, list, elements, entries, rows, values, content, hits, objects,
 *    docs, resources, payload, object, collection; compared case insensitively) take the resource name:
 *    an object (eg. payload) on any path, the items of an array or the values of a dictionary on a collection path
 *    only, which ends with a static segment (eg. the items of '/v1/companies' -> 'Company'). On an instance path
 *    (eg. '/v1/ledgers/{id}'), they are sub-collections named like the other properties ('entries' -> 'Entry').
 *    Different schemas with the same name: the input variant of a schema also used in output (eg. an enumeration
 *    accepting its tags, a body) is suffixed with 'Input' ('StatusInput'), an object whose properties are a 
 *    strict subset of the ones of another object with 'Summary' ('CompanySummary'), the other ones are numbered
 *    ('Status', 'Status2'...). The names and their order are stable: same definitions, same document
 */
export interface TSJSONSchemaFactorizationOptions {
    refThreshold?:number | null ;                       // minimal number of occurrences of a shared schema: default and minimum is 2 (a lower or invalid value gives 2)
    genericProperties?:string[] | null ;                // replaces TSDefaultGenericProperties (eg. [...TSDefaultGenericProperties, 'nodes'], [] for none). Case insensitive, the non string or empty items are ignored
    schemas?:TSDictionary<TSNode|TSParser> | null ;     // name -> definition. A sub-schema equal to the input or output schema of a definition (only enumerations and objects) is shared with this name (the input variant is suffixed with 'Input' if both are used and differ). Invalid names (^[a-zA-Z0-9.\-_]+$) or definitions give a null schema
}

// the default generic properties, whose content takes the name of the resource of the path (see TSJSONSchemaFactorizationOptions)
export const TSDefaultGenericProperties:readonly string[] = Object.freeze(['items', 'data', 'results', 'records', 'list', 'elements', 'entries', 'rows', 'values', 'content', 'hits', 'objects', 'docs', 'resources', 'payload', 'object', 'collection']) ;

export const JSON_SCHEMA_2020_12_URI = 'https://json-schema.org/draft/2020-12/schema' ;

// returns null for an invalid node definition
export function $jsonSchema(source:Nullable<TSNode|TSParser>, opts?:Nullable<TSJSONSchemaOptions>):TSDictionary|null {
    const parser = source instanceof TSParser ? source : _definedParser(source) ;
    if (!$ok(parser)) { return null ; }
    const o = $value(opts, {}) ;
    const root:TSJSONSchemaRoot = { holder:{ schema:_schema(parser, o) }, key:'schema', output:o.output } ;
    const defs = __factorizeJSONSchemas([root], o, '#/$defs/', false) ;
    if (!$ok(defs)) { return null ; }
    const schema:TSDictionary = root.holder.schema ;
    if (Object.keys(defs).length) { schema.$defs = defs ; }
    return opts?.schemaURI ? { $schema:JSON_SCHEMA_2020_12_URI, ...schema } : schema ;
}

// ================ private functions =======================
function _definedParser(node:Nullable<TSNode>):TSParser|null 
{ return $ok(node) ? TSParser.define(node) : null ; }

function _schema(parser:TSParser, opts:TSJSONSchemaOptions):TSDictionary {
    const d = parser.__description() ;
    let ret:TSDictionary ;
    switch (d.kind) {
        case 'object':     ret = _objectSchema(d, opts) ; break ;
        case 'dictionary': ret = _dictionarySchema(d, opts) ; break ;
        case 'array':      ret = _arraySchema(d, opts) ; break ;
        default:           ret = _leafSchema(parser, d, opts) ; break ;
    }
    if (d.specific) { _describe(ret, 'a specific validation or transformation, which is not described here, is applied') ; }
    return ret ;
}

function _objectSchema(d:TSParserDescription, opts:TSJSONSchemaOptions):TSDictionary {
    const properties:TSDictionary = {} ;
    const required:string[] = [] ;
    for (const [key, child] of Object.entries(d.properties!)) {
        const name = opts.output ? $value(d.outputAliases?.get(key), key) : key ;
        properties[name] = _schema(child, opts) ;
        if (child.mandatory) { required.push(name) ; }
    }
    const ret:TSDictionary = { type:'object', properties:properties } ;
    if (required.length) { ret.required = required ; }
    // the dropped items are accepted in input but never present in output
    ret.additionalProperties = d.dropsUncheckedItems ? !opts.output : !!d.acceptsUncheckedItems ;
    if (!opts.output) { _describeKeys(ret, d) ; }
    return ret ;
}

function _describeKeys(schema:TSDictionary, d:TSParserDescription) {
    if ($ok(d.keysCase) && d.keysCase !== TSCase.standard) { _describe(schema, `the keys are converted in ${d.keysCase} before validation`) ; }
    if (d.aliases?.size) {
        const aliases = Array.from(d.aliases.entries()).map(([alias, key]) => `'${alias}' for '${key}'`) ;
        _describe(schema, `accepted aliases: ${aliases.join(', ')}`) ;
    }
}

function _dictionarySchema(d:TSParserDescription, opts:TSJSONSchemaOptions):TSDictionary {
    const ret:TSDictionary = { type:'object', propertyNames:_keySchema(d.keys!, opts), additionalProperties:_schema(d.values!, opts) } ;
    if (d.mandatory) { ret.minProperties = 1 ; }
    return ret ;
}

// the keys of a JSON object are strings: integer keys are described as strings of digits
function _keySchema(keys:TSParser, opts:TSJSONSchemaOptions):TSDictionary {
    const s = _schema(keys, opts) ;
    if (s.type !== 'integer') { return s ; }
    if ($isarray(s.enum)) { return { type:'string', enum:s.enum.map(String) } ; }
    return { type:'string', pattern:$value(s.minimum, -1) >= 0 ? '^[0-9]+$' : '^-?[0-9]+$' } ;
}

function _arraySchema(d:TSParserDescription, opts:TSJSONSchemaOptions):TSDictionary {
    const ret:TSDictionary = { type:'array', items:_schema(d.items!, opts) } ;
    if ($value(d.min, 0) > 0) { ret.minItems = d.min ; }
    if ($ok(d.max)) { ret.maxItems = d.max ; }
    return ret ;
}

function _leafSchema(parser:TSParser, d:TSParserDescription, opts:TSJSONSchemaOptions):TSDictionary {
    const ret = __TSLeafSchemas[d.type as TSLeafOptionalNode](opts) ;
    const values = _enumValues(d, opts) ;
    if ($ok(values)) { _setEnum(ret, values) ; }
    if ($ok(d.defaultValue)) { 
        ret.default = typeof d.defaultValue === 'object' ? parser.rawEncode(d.defaultValue, { context:opts.context }) : d.defaultValue ; 
    }
    _addLeafOptions(ret, d) ;
    return ret ;
}

// an enumeration with tags accepts its tags (and its non string values), and is encoded in its values
// or in its tags if it is exported as an enum
function _enumValues(d:TSParserDescription, opts:TSJSONSchemaOptions):Array<string|number>|undefined {
    if (!$ok(d.enumeration)) { return undefined ; }
    if (!$ok(d.conversion)) { return d.enumeration ; }
    if (!opts.output) { return [...Object.keys(d.conversion), ...d.enumeration.filter(v => !$isstring(v))] ; }
    return d.exportsAsEnum ? Object.keys(d.conversion) : d.enumeration ;
}

// an enumeration replaces the constraints of the type
function _setEnum(schema:TSDictionary, values:Array<string|number>) {
    for (const k of ['format', 'pattern', 'minimum', 'maximum', 'anyOf', 'contentEncoding']) { delete schema[k] ; }
    const types = new Set(values.map(_jsonType)) ;
    schema.type = types.size === 1 ? [...types][0] : [...types] ;
    schema.enum = [...new Set(values)] ;
}

function _jsonType(v:string|number):string {
    if ($isstring(v)) { return 'string' ; }
    return Number.isInteger(v) ? 'integer' : 'number' ;
}

function _addLeafOptions(schema:TSDictionary, d:TSParserDescription) {
    const o = d.options ;
    if (!$ok(o)) { return ; }
    if (d.type === 'path' && o.absolute) { schema.pattern = '^/' ; }
    if (d.type === 'url' && $isarray(o.acceptedProtocols)) { _describe(schema, `accepted protocols: ${o.acceptedProtocols.join(', ')}`) ; }
    if (d.type === 'url' && o.refusesParameters) { _describe(schema, 'without query parameters') ; }
}

function _describe(schema:TSDictionary, text:string) 
{ schema.description = $isstring(schema.description) && schema.description.length ? `${schema.description}. ${text}` : text ; }

function _int(min:number, max:number):TSDictionary { return { type:'integer', minimum:min, maximum:max } ; }

// the codes are case insensitive in the accepted values
function _codes(set:Iterable<string>, description:string, opts:TSJSONSchemaOptions, inputDescription?:string):TSDictionary {
    const more = $isstring(inputDescription) ? `, ${inputDescription}` : '' ;
    const text = opts.output ? description : `${description} (case insensitive${more})` ;
    return { type:'string', enum:Array.from(set).sort((a, b) => a.localeCompare(b)), description:text } ;
}

const __TSJSONTypes:ReadonlyArray<string> = ['string', 'number', 'boolean'] ;

const __TSLeafSchemas:{ [key in TSLeafOptionalNode]:(opts:TSJSONSchemaOptions) => TSDictionary } = {
    'boolean':   () => ({ type:'boolean' }),
    'charset':   () => ({ type:'string', description:'a charset name (eg. utf8, latin1, ansi, mac, cp1252), case insensitive' }),
    'color':     (o) => ({ type:'string', description:o.output ? 'a CSS hexadecimal color (#rrggbbaa)' : 'a color: hexadecimal string (#RGB, #RRGGBB or #RRGGBBAA, the # being optional), web color name (eg. azure) or CSS rgb(), rgba(), hsl() or hsla() notation' }),
    'continent': (o) => _codes(TSContinentSet, 'a continent code', o),
    'country':   (o) => _codes(TSCountrySet, 'an ISO 3166-1 alpha-2 country code', o, 'ISO 3166-1 alpha-3 and numeric codes are also accepted'),
    'currency':  (o) => _codes(TSCurrencySet, 'an ISO 4217 currency code', o),
    'data':      (o) => ({ type:'string', contentEncoding:o.context === 'url' ? 'base64url' : 'base64' }),
    'date':      () => ({ type:'string', description:'an ISO 8601 date or date-time (eg. 2024-05-01T10:20:30)' }),
    'email':     () => ({ type:'string', format:'email' }),
    'hexa':      () => ({ type:'string', pattern:'^(?:[0-9A-Fa-f]{2})*$', description:'hexadecimal data' }),
    'int':       () => _int(INT_MIN, INT_MAX),
    'int8':      () => _int(INT8_MIN, INT8_MAX),
    'int16':     () => _int(INT16_MIN, INT16_MAX),
    'int32':     () => _int(INT32_MIN, INT32_MAX),
    'ipaddress': () => ({ type:'string', anyOf:[{ format:'ipv4' }, { format:'ipv6' }] }),
    'ipv4':      () => ({ type:'string', format:'ipv4' }),
    'ipv6':      () => ({ type:'string', format:'ipv6' }),
    'jsdate':    (o) => ({ type:'string', format:'date-time', ...(o.output ? {} : { description:'other forms of dates (eg. 2024/05/01, May 1, 2024) are also accepted' }) }),
    'language':  (o) => _codes(TSLanguageSet, 'an ISO 639-1 language code', o),
    'native':    () => ({ type:[...__TSJSONTypes] }),
    'number':    () => ({ type:'number' }),
    'paper':     (o) => _codes(Object.keys(TSDocumentFormats), 'a document format', o),
    'path':      () => ({ type:'string', description:'a file path' }),
    'phone':     () => ({ type:'string', description:'a phone number, encoded in its international form (eg. +33 612345678)' }),
    'string':    () => ({ type:'string' }),
    'uint8':     () => _int(0, UINT8_MAX),
    'uint16':    () => _int(0, UINT16_MAX),
    'uint32':    () => _int(0, UINT32_MAX),
    'unsigned':  () => _int(0, UINT_MAX),
    'url':       () => ({ type:'string', format:'uri' }),
    'uuid':      () => ({ type:'string', format:'uuid' }),
} ;

// ================ factorization of the schemas =======================
/**
 * @internal
 * a schema to factorize, at holder[key]
 */
export interface TSJSONSchemaRoot {
    holder:TSDictionary ;
    key:string ;
    hint?:string | null ;       // the source of the name of the schema if it is shared (eg. 'createCompany Body')
    property?:boolean | null ;  // the hint is a property or a parameter name (preferred to the other hints)
    output?:boolean | null ;    // the schema describes encoded values
    path?:string | null ;       // the path of the end point, which gives the resource name (eg. '/v1/companies/{id}' -> 'Company')
    suffix?:string | null ;     // added to the resource name of the root schema (eg. 'Query')
}

/**
 * @internal
 * returns the schema of a node or a parser without factorization, or null for an invalid node definition
 */
export function __rawJSONSchema(source:Nullable<TSNode|TSParser>, opts?:Nullable<TSJSONSchemaOptions>):TSDictionary|null {
    const parser = source instanceof TSParser ? source : _definedParser(source) ;
    return $ok(parser) ? _schema(parser, $value(opts, {})) : null ;
}

/**
 * @internal
 * factorizes in place the schemas of the roots (see TSJSONSchemaFactorizationOptions): the shared sub-schemas 
 * are referenced with refPrefix + name. Returns the shared schemas by name (sorted), or null if the schemas
 * option is invalid or uses one of the reserved names
 */
export function __factorizeJSONSchemas(roots:TSJSONSchemaRoot[], opts:TSJSONSchemaFactorizationOptions, refPrefix:string, sharesRoots:boolean, reservedNames:string[] = []):TSDictionary|null {
    const f = new TSSchemaFactorizer(refPrefix, _genericProperties(opts.genericProperties)) ;
    if (!f.registerNamedSchemas(opts.schemas, reservedNames)) { return null ; }
    for (const root of roots) { f.addRoot(root) ; }
    f.share(_refThreshold(opts.refThreshold), reservedNames) ;
    for (const root of roots) { root.holder[root.key] = f.emit(root.holder[root.key], !sharesRoots) ; }
    return f.sharedSchemas() ;
}

// a lower, invalid or missing threshold gives 2
function _refThreshold(n:Nullable<number>):number
{ return typeof n === 'number' && n >= 2 ? Math.floor(n) : 2 ; }

// the annotations of a usage, which are not compared and stay beside the $ref when they differ between the occurrences
const __TSSchemaAnnotations = new Set(['description', 'default', 'examples', 'example', 'title', 'deprecated', 'readOnly', 'writeOnly', '$comment']) ;
// the properties whose items or value take the name of the resource of the path
// lowercased, the invalid items being ignored
function _genericProperties(properties:Nullable<readonly string[]>):Set<string> {
    const list = $isarray(properties) ? properties : TSDefaultGenericProperties ;
    return new Set(list.filter(p => $isstring(p) && p.length > 0).map(p => p.toLowerCase())) ;
}
// the sub-schema keywords -> the suffix of the name of the sub-schema
const __TSSchemaSubSchema = new Map([['items', 'Item'], ['additionalProperties', 'Value'], ['propertyNames', 'Key'], ['contains', 'Item'], ['not', ''], ['if', ''], ['then', ''], ['else', '']]) ;
const __TSSchemaSubSchemas = new Set(['anyOf', 'oneOf', 'allOf', 'prefixItems']) ;
const __TSSchemaSubSchemasMaps = new Set(['properties', 'patternProperties', '$defs']) ;
const __TSSchemaNameRegex = /^[a-zA-Z0-9.\-_]+$/ ;

// the priority of the hints: explicit name (schemas option), property name, other hint (the built-in types have their own names)
const NAMED = 0, PROPERTY = 1, HINT = 2 ;

interface TSSchemaHint { 
    name:string ; 
    priority:number ; 
    resource?:string ;          // the singular name of the resource of the path
    collection?:boolean ;       // the path ends with a static segment (a collection, not an instance)
    element?:string ;           // the name of the items or values (generic property)
}

interface TSBuiltinSchema {
    name:string ;
    description:string ;        // of the encoded values
    inputDescription?:string ;  // of the accepted values when it is different
}

interface TSSchemaEntry {
    id:number ;                             // the sub-schemas have lower ids than their containers
    node?:TSDictionary ;                    // the first occurrence
    order:number ;                          // the order of the first occurrence
    count:number ;                          // the occurrences, including the ones in the occurrences of the containers
    inRoots:number ;                        // the occurrences which are not in another composite schema
    containers:Map<number, number> ;        // container id -> occurrences in all the occurrences of the container
    annotations:Map<string, Map<string, [any, number]>> ; // annotation -> canonical value -> [value, occurrences]
    common:Map<string, [string, any]> ;     // annotation given by all the occurrences -> [canonical value, value] of the shared schema
    hint:TSSchemaHint ;
    output:boolean ;                        // used to describe encoded values
    builtin?:TSBuiltinSchema ;
    inputName?:string ;                     // of the input variant of a built-in type, if used
    named?:string ;
    namedInput?:boolean ;                   // named with the input variant of the definition
    occurrences:number ;                    // once the containers are shared
    shared:boolean ;
    name?:string ;
}

class TSSchemaFactorizer {
    private readonly _list:TSSchemaEntry[] = [] ;
    private readonly _bySignature = new Map<string, TSSchemaEntry>() ;
    private readonly _byNode = new Map<TSDictionary, TSSchemaEntry>() ;
    private readonly _shared:TSDictionary = {} ;
    private _registering = false ;
    private _order = 0 ;

    public constructor(private readonly _refPrefix:string, private readonly _generic:Set<string>) {}

    // the named schemas (output and input variants) are recognized by their signature
    public registerNamedSchemas(schemas:Nullable<TSDictionary<TSNode|TSParser>>, reservedNames:string[]):boolean {
        this._registering = true ;
        for (const [name, definition] of Object.entries($value(schemas, {}))) {
            if (!__TSSchemaNameRegex.test(name) || !$issafekey(name) || reservedNames.includes(name)) { return false ; }
            const parser = definition instanceof TSParser ? definition : _definedParser(definition) ;
            if (!$ok(parser)) { return false ; }
            for (const output of [true, false]) {
                const schema = _schema(parser, { output:output }) ;
                if (!_iscomposite(schema)) { continue ; } // a simple schema is never shared
                const found:number[] = [] ;
                this._signature(schema, { name:name, priority:NAMED }, output, found) ;
                const e = this._list[found[0]] ;
                if (!$ok(e.named)) { e.named = name ; e.namedInput = !output ; }
            }
        }
        this._registering = false ;
        return true ;
    }

    public addRoot(root:TSJSONSchemaRoot) {
        const found:number[] = [] ;
        this._signature(root.holder[root.key], _rootHint(root), !!root.output, found) ;
        for (const id of found) { this._list[id].inRoots++ ; }
    }

    // the containers are processed before their sub-schemas, which occur once in a shared container
    public share(threshold:number, reservedNames:string[]) {
        for (let i = this._list.length - 1 ; i >= 0 ; i--) {
            const e = this._list[i] ;
            let n = e.inRoots ;
            for (const [id, count] of e.containers) {
                const c = this._list[id] ;
                n += (count / c.count) * (c.shared ? 1 : c.occurrences) ;
            }
            e.occurrences = n ;
            e.shared = n > 0 && ($ok(e.named) || $ok(e.builtin) || n >= threshold) ;
            if (e.shared) { _setCommonAnnotations(e) ; }
        }
        this._name(reservedNames) ;
    }

    // returns the schema with its shared sub-schemas replaced by references
    public emit(node:any, inline:boolean):any {
        if (!_isschema(node)) { return node ; }
        const e = this._byNode.get(node) ;
        return e?.shared && !inline ? this._reference(node, e) : this._copy(node, e, false) ;
    }

    public sharedSchemas():TSDictionary {
        const ret:TSDictionary = {} ;
        for (const name of Object.keys(this._shared).sort(__compareNames)) { ret[name] = this._shared[name] ; }
        return ret ;
    }

    // the signature of the node at its place: a composite schema is replaced by its id and its annotations
    private _signature(node:any, hint:TSSchemaHint, output:boolean, found:number[]):string {
        if (!_isschema(node)) { return _canonical(node) ; }
        const composite = _iscomposite(node) ;
        const inner:number[] = composite ? [] : found ;
        const fields:string[] = [] ;
        const annotations:TSDictionary<string> = {} ;
        for (const k of Object.keys(node).sort(__compareNames)) {
            if (composite && __TSSchemaAnnotations.has(k)) { annotations[k] = _canonical(node[k]) ; }
            else { fields.push(`${JSON.stringify(k)}:${this._memberSignature(k, node[k], hint, output, inner)}`) ; }
        }
        const signature = `{${fields.join(',')}}` ;
        if (!composite) { return signature ; }
        const e = this._entry(signature, node, hint, output, annotations, inner) ;
        found.push(e.id) ;
        return `{"$id":${e.id}` + Object.entries(annotations).map(([k, v]) => ',' + JSON.stringify(k) + ':' + v).join('') + '}' ;
    }

    private _memberSignature(k:string, v:any, hint:TSSchemaHint, output:boolean, found:number[]):string {
        if (__TSSchemaSubSchemasMaps.has(k) && _isschema(v)) {
            const members = Object.keys(v).sort(__compareNames).map(p => JSON.stringify(p) + ':' + this._signature(v[p], _propertyHint(p, v[p], hint, this._generic), output, found)) ;
            return '{' + members.join(',') + '}' ;
        }
        const suffix = __TSSchemaSubSchema.get(k) ;
        if ($ok(suffix) && _isschema(v)) { return this._signature(v, _subSchemaHint(hint, suffix), output, found) ; }
        if (__TSSchemaSubSchemas.has(k) && $isarray(v)) { return '[' + v.map(s => this._signature(s, hint, output, found)).join(',') + ']' ; }
        // the required properties are a set
        return _canonical(k === 'required' && $isarray(v) ? [...v].sort(__compareNames) : v) ;
    }

    private _entry(signature:string, node:TSDictionary, hint:TSSchemaHint, output:boolean, annotations:TSDictionary<string>, inner:number[]):TSSchemaEntry {
        let e = this._bySignature.get(signature) ;
        if (!$ok(e)) {
            e = { id:this._list.length, order:0, count:0, inRoots:0, containers:new Map(), annotations:new Map(), common:new Map(), hint:hint, 
                  output:false, builtin:_builtinSchemas().get(signature), occurrences:0, shared:false } ;
            this._list.push(e) ;
            this._bySignature.set(signature, e) ;
        }
        if (this._registering) { return e ; }
        this._byNode.set(node, e) ;
        if (e.count === 0) { e.node = node ; e.order = this._order++ ; e.hint = hint ; }
        else if (hint.priority < e.hint.priority) { e.hint = hint ; }
        _countAnnotations(e.annotations, node, annotations) ;
        e.count++ ;
        e.output ||= output ;
        for (const id of inner) { const c = this._list[id].containers ; c.set(e.id, $value(c.get(e.id), 0) + 1) ; }
        return e ;
    }

    // explicit names first, then the built-in types and the other schemas in the order of their first occurrence
    private _name(reservedNames:string[]) {
        const taken = new Set(reservedNames) ;
        const shared = this._list.filter(e => e.shared).sort((a, b) => a.order - b.order) ;
        const named = shared.filter(e => $ok(e.named)).sort((a, b) => Number(!!a.namedInput) - Number(!!b.namedInput) || a.order - b.order) ;
        for (const e of named) { e.name = _freeName(taken.has(e.named!) && e.namedInput ? `${e.named}Input` : e.named!, taken) ; }
        for (const e of shared) { if (!$ok(e.name) && $ok(e.builtin)) { e.name = _freeName(e.builtin.name, taken) ; } }
        for (const e of shared) { if (_usesBuiltinInput(e)) { e.inputName = _freeName(`${e.name}Input`, taken) ; } }
        for (const [hint, group] of _unnamedGroups(shared)) { _nameGroup(hint, group, taken) ; }
    }

    // the input usages of a built-in type reference its input schema, which gives the input description
    private _reference(node:TSDictionary, e:TSSchemaEntry):TSDictionary {
        this._define(e.name!, () => this._copy(e.node!, e, true)) ;
        const input = $ok(e.inputName) && node.description === e.builtin!.inputDescription ;
        if (input) { this._define(e.inputName!, () => ({ $ref:this._refPrefix + e.name, description:e.builtin!.inputDescription })) ; }
        const ret:TSDictionary = { $ref:this._refPrefix + (input ? e.inputName : e.name) } ;
        for (const [k, v] of Object.entries(node)) {
            if (__TSSchemaAnnotations.has(k) && !(input && k === 'description') && e.common.get(k)?.[0] !== _canonical(v)) { ret[k] = v ; }
        }
        return ret ;
    }

    private _define(name:string, schema:() => TSDictionary) {
        if (!$ok(this._shared[name])) {
            this._shared[name] = true ; // reserves the place (and the order of the keys) while schema() defines the inner schemas
            this._shared[name] = schema() ; // NOSONAR: intended second assignment, replaces the reservation above
        }
    }

    // a shared schema keeps only the annotations given by all its occurrences, with their most frequent value
    private _copy(node:TSDictionary, e:TSSchemaEntry|undefined, shared:boolean):TSDictionary {
        const ret:TSDictionary = {} ;
        for (const [k, v] of Object.entries(node)) {
            if (!shared || !__TSSchemaAnnotations.has(k)) { ret[k] = this._emitMember(k, v) ; }
            else if (e!.common.has(k)) { ret[k] = e!.common.get(k)![1] ; }
        }
        return ret ;
    }

    private _emitMember(k:string, v:any):any {
        if (__TSSchemaSubSchemasMaps.has(k) && _isschema(v)) {
            const ret:TSDictionary = {} ;
            for (const [p, s] of Object.entries(v)) { ret[p] = this.emit(s, false) ; }
            return ret ;
        }
        if (__TSSchemaSubSchema.has(k)) { return this.emit(v, false) ; }
        return __TSSchemaSubSchemas.has(k) && $isarray(v) ? v.map(s => this.emit(s, false)) : v ;
    }
}

function _isschema(o:any):o is TSDictionary { return $isobject(o) && !$isarray(o) ; }

// only the enumerations and the objects with properties are shared (not the simple leaves, the arrays and the dictionaries)
function _iscomposite(s:TSDictionary):boolean
{ return $isarray(s.enum) || (s.type === 'object' && Object.keys($value(s.properties, {})).length > 0) ; }

// an array or a dictionary
function _iscollection(s:any):boolean
{ return _isschema(s) && (s.type === 'array' || (s.type === 'object' && !_iscomposite(s) && _isschema(s.additionalProperties))) ; }

function _countAnnotations(counts:Map<string, Map<string, [any, number]>>, node:TSDictionary, annotations:TSDictionary<string>) {
    for (const [k, canonical] of Object.entries(annotations)) {
        let values = counts.get(k) ;
        if (!$ok(values)) { values = new Map() ; counts.set(k, values) ; }
        const n = values.get(canonical) ;
        if ($ok(n)) { n[1]++ ; } else { values.set(canonical, [node[k], 1]) ; }
    }
}

// an annotation given by all the occurrences goes in the shared schema with its most frequent value (the first one if equal)
function _setCommonAnnotations(e:TSSchemaEntry) {
    for (const [k, values] of e.annotations) {
        let total = 0, best:[string, any, number] | undefined = undefined ;
        for (const [canonical, [value, n]] of values) {
            total += n ;
            if (!$ok(best) || n > best[2]) { best = [canonical, value, n] ; }
        }
        if (total === e.count && $ok(best)) { e.common.set(k, [best[0], best[1]]) ; }
    }
    if ($ok(e.builtin)) { e.common.set('description', [_canonical(e.builtin.description), e.builtin.description]) ; }
}

function _usesBuiltinInput(e:TSSchemaEntry):boolean {
    const input = e.builtin?.inputDescription ;
    return $ok(input) && !!e.annotations.get('description')?.has(_canonical(input)) ;
}

// the input variant of a schema used in output is suffixed by 'Input', a sub-object by 'Summary'
function _nameGroup(hint:string, group:TSSchemaEntry[], taken:Set<string>) {
    const withOutput = group.some(e => e.output) ;
    const summaries = new Set(group.filter(e => group.some(f => f !== e && f.output === e.output && _isSubObject(e, f)))) ;
    group.sort((a, b) => Number(b.output) - Number(a.output) || Number(summaries.has(a)) - Number(summaries.has(b)) || a.order - b.order) ;
    for (const e of group) {
        const summary = summaries.has(e) ? 'Summary' : '' ;
        e.name = _freeName(hint + summary + (e.output || !withOutput ? '' : 'Input'), taken) ;
    }
}

// the properties of e are a strict subset of the ones of f
function _isSubObject(e:TSSchemaEntry, f:TSSchemaEntry):boolean {
    const ep = e.node?.properties, fp = f.node?.properties ;
    if (!_isschema(ep) || !_isschema(fp)) { return false ; }
    const keys = Object.keys(ep) ;
    return keys.length < Object.keys(fp).length && keys.every(k => $ok(fp[k])) ;
}

// a root schema of an end point is named after the resource of its path (eg. '/v1/companies/{id}' -> 'Company')
function _rootHint(root:TSJSONSchemaRoot):TSSchemaHint {
    const resource = _pathResource(root.path) ;
    const segments = $value(root.path, '').split('/').filter(s => s.length) ;
    const collection = segments.length > 0 && !segments.at(-1)!.includes('{') ;
    if (root.property) { return { name:_schemaName(root.hint), priority:PROPERTY, resource:resource, collection:collection } ; }
    return { name:$ok(resource) ? resource + $value(root.suffix, '') : _schemaName(root.hint), priority:HINT, resource:resource, collection:collection } ;
}

// the last static segment of the path (but a version like 'v1'), in singular
function _pathResource(path:Nullable<string>):string|undefined {
    const segments = $value(path, '').split('/').filter(s => s.length && !s.includes('{') && !/^v\d+$/i.test(s)) ;
    if (!segments.length) { return undefined ; }
    const name = _schemaName(segments.at(-1)!) ;
    return $value(_singularName(name), name) ;
}

// a generic property (eg. 'items', 'payload') takes the name of the resource of the path: an object on any path, 
// the items or values of a collection on a collection path only (eg. not the entries of '/v1/ledgers/{id}')
function _propertyHint(property:string, schema:any, parent:TSSchemaHint, generic:Set<string>):TSSchemaHint {
    const hint:TSSchemaHint = { name:_schemaName(property), priority:PROPERTY, resource:parent.resource, collection:parent.collection } ;
    if (!$ok(parent.resource) || !generic.has(property.toLowerCase())) { return hint ; }
    if (_iscollection(schema)) { return parent.collection ? { ...hint, element:parent.resource } : hint ; }
    return { ...hint, name:parent.resource, priority:HINT } ;
}

function _subSchemaHint(hint:TSSchemaHint, suffix:string):TSSchemaHint {
    const ret:TSSchemaHint = { name:_subSchemaName(hint.name, suffix), priority:hint.priority, resource:hint.resource, collection:hint.collection } ;
    return $ok(hint.element) && suffix !== 'Key' ? { ...ret, name:hint.element, priority:HINT } : ret ;
}

// JSON with sorted keys
function _canonical(v:any):string {
    if ($isarray(v)) { return '[' + v.map(_canonical).join(',') + ']' ; }
    if ($isobject(v)) { return '{' + Object.keys(v).sort(__compareNames).map(k => JSON.stringify(k) + ':' + _canonical((v as TSDictionary)[k])).join(',') + '}' ; }
    return $ok(v) ? JSON.stringify(v) : 'null' ;
}

/** @internal - locale independent comparison of the names (also used by tsopenapi) */
export function __compareNames(a:string, b:string):number {
    if (a === b) { return 0 ; }
    return a < b ? -1 : 1 ;
}

// PascalCase of the words of the hint, in ASCII (eg. 'legalForm' -> 'LegalForm', 'get /v1/companies/{id}' -> 'GetV1CompaniesId')
function _schemaName(hint:Nullable<string>):string {
    const words = $ascii(hint).split(/[^A-Za-z0-9]+/).filter(w => w.length) ;
    return words.length ? words.map(w => w[0].toUpperCase() + w.slice(1)).join('') : 'Schema' ;
}

// the items and values take the singular of the name ('lineItems' -> 'LineItem'), or a suffix ('data' -> 'DataItem')
function _subSchemaName(name:string, suffix:string):string {
    const singular = suffix === 'Item' || suffix === 'Value' ? _singularName(name) : null ;
    return $value(singular, name + suffix) ;
}

const __TSIrregularPlurals = new Map([
    ['people', 'person'], ['children', 'child'], ['men', 'man'], ['women', 'woman'], ['mice', 'mouse'], ['geese', 'goose'], 
    ['feet', 'foot'], ['teeth', 'tooth'], ['indices', 'index'], ['matrices', 'matrix'], ['vertices', 'vertex'], ['criteria', 'criterion'],
    ['analyses', 'analysis'], ['quizzes', 'quiz'], ['buses', 'bus'], ['campuses', 'campus'], ['caches', 'cache'], ['niches', 'niche'],
    ['causes', 'cause'], ['houses', 'house'], ['pauses', 'pause'], ['clauses', 'clause'], ['movies', 'movie'], ['cookies', 'cookie']
]) ;
const __TSInvariablePlurals = new Set(['data', 'metadata', 'news', 'series', 'species', 'information', 'equipment', 'media', 'sheep', 'fish', 'deer', 'aircraft']) ;
const __TSPluralRules:Array<[RegExp, string]> = [
    [/([^aeiou])ies$/, '$1y'],                                  // companies -> company
    [/(ss|x|ch|sh|zz|tus|nus|rus|pus)es$/, '$1'],               // addresses, boxes, matches, statuses, bonuses, viruses...
    [/([^siu])s$/, '$1']                                        // but status, analysis, address are singular
] ;

// the English singular of the last word of a PascalCase name, null if it is not a plural or if it is invariable
function _singularName(name:string):string|null {
    const i = Math.max(0, name.search(/[A-Z][^A-Z]*$/)) ;
    const word = name.slice(i).toLowerCase() ;
    if (__TSInvariablePlurals.has(word)) { return null ; }
    let singular = __TSIrregularPlurals.get(word) ;
    for (const [regex, by] of __TSPluralRules) {
        if ($ok(singular)) { break ; }
        if (regex.test(word)) { singular = word.replace(regex, by) ; }
    }
    return $ok(singular) && singular.length && singular !== word ? name.slice(0, i) + singular[0].toUpperCase() + singular.slice(1) : null ;
}

// the shared schemas still without a name, grouped by the name of their hint (in the order of their first occurrence)
function _unnamedGroups(shared:TSSchemaEntry[]):Map<string, TSSchemaEntry[]> {
    const groups = new Map<string, TSSchemaEntry[]>() ;
    for (const e of shared) {
        if ($ok(e.name)) { continue ; }
        const group = groups.get(e.hint.name) ;
        if ($ok(group)) { group.push(e) ; } else { groups.set(e.hint.name, [e]) ; }
    }
    return groups ;
}

function _freeName(name:string, taken:Set<string>):string {
    let ret = name ;
    let i = 2 ;
    while (taken.has(ret)) { ret = `${name}${i++}` ; }
    taken.add(ret) ;
    return ret ;
}

// signature of the schema of the built-in code types -> its name and descriptions
let __TSBuiltinSchemas:Map<string, TSBuiltinSchema> | undefined = undefined ;
function _builtinSchemas():Map<string, TSBuiltinSchema> {
    if (!$ok(__TSBuiltinSchemas)) {
        const types:Array<[TSLeafOptionalNode, string]> = [['continent', 'TSContinent'], ['country', 'TSCountry'], ['currency', 'TSCurrency'], ['language', 'TSLanguage'], ['paper', 'TSDocumentFormat']] ;
        __TSBuiltinSchemas = new Map(types.map(([type, name]):[string, TSBuiltinSchema] => {
            const s = __TSLeafSchemas[type]({ output:true }) ;
            const description:string = s.description ;
            const inputDescription:string = __TSLeafSchemas[type]({}).description ;
            for (const k of __TSSchemaAnnotations) { delete s[k] ; }
            return [_canonical(s), { name:name, description:description, inputDescription:inputDescription !== description ? inputDescription : undefined }] ;
        })) ;
    }
    return __TSBuiltinSchemas ;
}
