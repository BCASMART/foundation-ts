import { $isarray, $isstring, $ok, $value } from "./core";
import { TSDocumentFormats } from "./tsgeometry";
import { TSCase, TSLeafOptionalNode, TSNode, TSParser, TSParserDescription } from "./tsparser";
import { INT_MAX, INT_MIN, INT8_MAX, INT8_MIN, INT16_MAX, INT16_MIN, INT32_MAX, INT32_MIN, Nullable, TSContinentSet, TSCountrySet, 
         TSCurrencySet, TSDictionary, TSLanguageSet, UINT_MAX, UINT8_MAX, UINT16_MAX, UINT32_MAX } from "./types";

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
 */
export interface TSJSONSchemaOptions {
    output?:boolean | null ;            // describes the encoded values (eg. responses) instead of the accepted ones (eg. requests)
    context?:'url' | 'json' | null ;    // 'url' for the query and path parameters (data in base64url). Default is 'json'
    schemaURI?:boolean | null ;         // adds the $schema of JSON Schema 2020-12 to the root schema
}

export const JSON_SCHEMA_2020_12_URI = 'https://json-schema.org/draft/2020-12/schema' ;

// returns null for an invalid node definition
export function $jsonSchema(source:Nullable<TSNode|TSParser>, opts?:Nullable<TSJSONSchemaOptions>):TSDictionary|null {
    const parser = source instanceof TSParser ? source : _definedParser(source) ;
    if (!$ok(parser)) { return null ; }
    const schema = _schema(parser, $value(opts, {})) ;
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
    ret.additionalProperties = !!d.acceptsUncheckedItems ;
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
