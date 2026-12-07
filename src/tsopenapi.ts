import { $ftrim, $isfunction, $isproperty, $ok, $strlen, $value } from "./core";
import { TSError } from "./tserrors";
import { $jsonSchema, TSJSONSchemaOptions } from "./tsjsonschema";
import { TSLeafOptionalNode, TSNode, TSParser } from "./tsparser";
import { Verb } from "./tsrequest";
import { TSEndPoint, TSEndPointController, TSEndpointsDefinition } from "./tsserver_types";
import { Nullable, TSDictionary } from "./types";
import { $yaml } from "./yaml";

/**
 * OpenAPI 3.1 document of TSServer end points definitions.
 * 
 * - the paths are written with the OpenAPI {param} syntax (the types of the path parameters 
 *   give their schemas, string by default) 
 * - the query definition gives the query parameters (in:'query', required if mandatory). 
 *   A dictionary query definition gives a unique free form parameter named 'query'
 * - the body definition gives the application/json request body (required if mandatory)
 * - the response definition gives the application/json schema of the 200 response. 
 *   The 'default' response is the JSON error sent by TSServer (see TSServerError component)
 * - the summary, description, tags, operationId and deprecated fields of the end points are copied
 * 
 * The schemas are JSON Schema 2020-12 schemas (see $jsonSchema())
 * 
 * The document is returned as an object by default, or as a string with the
 * format option: 'json' (JSON.stringify() with a 2 spaces indentation) or 'yaml' (see $yaml())
 */
export const OPENAPI_VERSION = '3.1.0' ;
export const OPENAPI_DEFAULT_PATH = '/openapi.json' ;

export interface TSOpenAPIInfo {
    title:string ;
    version:string ;
    description?:string | null ;
}

export interface TSOpenAPIServer {
    url:string ;
    description?:string | null ;
}

export interface TSOpenAPIOptions {
    servers?:TSOpenAPIServer[] | null ;
}

export type TSOpenAPIFormat = 'object' | 'json' | 'yaml' ;

export interface TSOpenAPIDocumentOptions extends TSOpenAPIOptions {
    format?:TSOpenAPIFormat | null ; // default is 'object'
}

// the openAPI option of TSServer: GET on path (default '/openapi.json') returns the JSON document
// and GET on the same path with a '.yaml' extension instead of '.json' (default '/openapi.yaml')
// returns the YAML document
export interface TSServerOpenAPIOptions extends TSOpenAPIOptions {
    path?:string | null ;
    info:TSOpenAPIInfo ;
}

export function $openAPIDocument(definitions:Nullable<TSDictionary<TSEndpointsDefinition>>, info:TSOpenAPIInfo, opts:TSOpenAPIDocumentOptions & { format:'json' | 'yaml' }):string ;
export function $openAPIDocument(definitions:Nullable<TSDictionary<TSEndpointsDefinition>>, info:TSOpenAPIInfo, opts?:Nullable<TSOpenAPIDocumentOptions & { format?:'object' | null }>):TSDictionary ;
export function $openAPIDocument(definitions:Nullable<TSDictionary<TSEndpointsDefinition>>, info:TSOpenAPIInfo, opts?:Nullable<TSOpenAPIDocumentOptions>):TSDictionary | string ;
export function $openAPIDocument(definitions:Nullable<TSDictionary<TSEndpointsDefinition>>, info:TSOpenAPIInfo, opts?:Nullable<TSOpenAPIDocumentOptions>):TSDictionary | string {
    const format = $value(opts?.format, 'object') ;
    if (format !== 'object' && format !== 'json' && format !== 'yaml') {
        TSError.throw(`$openAPIDocument(): bad format '${format}'`, { format:format }) ;
    }
    const doc = _openAPIObject(definitions, info, opts) ;
    switch (format) {
        case 'json': return JSON.stringify(doc, undefined, 2) ;
        case 'yaml': return $yaml(doc) ;
        default: return doc ;
    }
}

// ================ private functions =======================
function _openAPIObject(definitions:Nullable<TSDictionary<TSEndpointsDefinition>>, info:TSOpenAPIInfo, opts?:Nullable<TSOpenAPIOptions>):TSDictionary {
    if (!$strlen(info?.title) || !$strlen(info?.version)) { 
        TSError.throw('$openAPIDocument(): info must have a title and a version', { info:info }) ; 
    }
    const doc:TSDictionary = { openapi:OPENAPI_VERSION, info:_info(info) } ;
    if (opts?.servers?.length) { doc.servers = opts.servers.map(_server) ; }

    const paths:TSDictionary = {} ;
    for (const [path, definition] of Object.entries($value(definitions, {}))) {
        const [openAPIPath, parameters] = _pathAndParameters(path) ;
        const item:TSDictionary = $value(paths[openAPIPath], {}) ;
        for (const [verb, ep] of _endPoints(definition)) {
            const method = verb.toLowerCase() ;
            if (!$ok(item[method])) { item[method] = _operation(ep, parameters, path) ; }
        }
        paths[openAPIPath] = item ;
    }
    doc.paths = paths ;
    doc.components = { schemas:{ TSServerError:__TSServerErrorSchema } } ;
    return doc ;
}

const __TSServerErrorSchema = {
    type:'object',
    properties:{
        status:{ type:'integer', description:'the HTTP status of the response' },
        error:{ type:'string', description:'the error message' },
        info:{ type:'object', description:'informations about the error (eg. info.errors for a bad query or body)' },
        errorCode:{ type:'integer' }
    },
    required:['status', 'error']
} ;

function _info(info:TSOpenAPIInfo):TSDictionary {
    const ret:TSDictionary = { title:info.title, version:info.version } ;
    if ($strlen(info.description)) { ret.description = info.description ; }
    return ret ;
}

function _server(server:TSOpenAPIServer):TSDictionary {
    const ret:TSDictionary = { url:$ftrim(server.url) } ;
    if ($strlen(server.description)) { ret.description = server.description ; }
    return ret ;
}

// an end points definition is a controller, an end point or a dictionary of them by method (see TSEndpointsDefinition)
function _endPoints(definition:TSEndpointsDefinition):Array<[Verb, TSEndPoint]> {
    if ($isfunction(definition)) { return [[Verb.Get, { controller:definition as TSEndPointController }]] ; }
    if ($isproperty(definition, 'controller')) { return [[Verb.Get, definition as TSEndPoint]] ; }
    const ret:Array<[Verb, TSEndPoint]> = [] ;
    for (const verb of Object.values(Verb)) {
        const ep = (definition as TSDictionary)[verb] ;
        if ($isfunction(ep)) { ret.push([verb, { controller:ep }]) ; }
        else if ($ok(ep)) { ret.push([verb, ep]) ; }
    }
    return ret ;
}

// the parametric tokens {name} or {name:type} of a path (see TSServerEndPoint)
const __TSPathTokenRegex = /\{([A-Za-z][\w.-]*)(?::([A-Za-z][A-Za-z0-9]*))?\}/g ;

function _pathAndParameters(path:string):[string, TSDictionary[]] {
    const parameters:TSDictionary[] = [] ;
    const openAPIPath = $ftrim(path).replaceAll(__TSPathTokenRegex, (_, name:string, type?:string) => {
        const schema = $jsonSchema($value(type?.toLowerCase(), 'string') as TSLeafOptionalNode, { context:'url' }) ;
        if (!$ok(schema)) { TSError.throw(`$openAPIDocument(): unknown type '${type}' of token '${name}' in path '${path}'`, { path:path }) ; }
        parameters.push({ name:name, in:'path', required:true, schema:schema }) ;
        return `{${name}}` ;
    }) ;
    return [openAPIPath, parameters] ;
}

function _operation(ep:TSEndPoint, pathParameters:TSDictionary[], path:string):TSDictionary {
    const op:TSDictionary = {} ;
    if ($strlen(ep.summary)) { op.summary = ep.summary ; }
    if ($strlen(ep.description)) { op.description = ep.description ; }
    if (ep.tags?.length) { op.tags = [...ep.tags] ; }
    if ($strlen(ep.operationId)) { op.operationId = ep.operationId ; }
    if (ep.deprecated) { op.deprecated = true ; }

    const parameters = [...pathParameters, ..._queryParameters(_parser(ep.query as TSNode, 'query', path))] ;
    if (parameters.length) { op.parameters = parameters ; }

    const body = _parser(ep.body, 'body', path) ;
    if ($ok(body)) {
        op.requestBody = { required:body.mandatory, content:{ 'application/json':{ schema:$jsonSchema(body) } } } ;
    }
    op.responses = _responses(_parser(ep.response, 'response', path)) ;
    return op ;
}

function _parser(node:Nullable<TSNode>, kind:string, path:string):TSParser|null {
    if (!$ok(node)) { return null ; }
    const errors:string[] = [] ;
    const parser = TSParser.define(node, errors) ;
    if (!$ok(parser)) { TSError.throw(`$openAPIDocument(): end points path '${path}' has invalid ${kind} definition.`, { path:path, parserErrors:errors }) ; }
    return parser ;
}

function _queryParameters(parser:TSParser|null):TSDictionary[] {
    if (!$ok(parser)) { return [] ; }
    const opts:TSJSONSchemaOptions = { context:'url' } ;
    const d = parser.__description() ;
    if (d.kind !== 'object') {
        // a dictionary (or a non object query): a free form parameter
        return [{ name:'query', in:'query', required:parser.mandatory, style:'form', explode:true, schema:$jsonSchema(parser, opts) }] ;
    }
    return Object.entries(d.properties!).map(([name, child]) => {
        const p:TSDictionary = { name:name, in:'query', required:child.mandatory, schema:$jsonSchema(child, opts) } ;
        if (child.nodeType() === 'array') { p.style = 'form' ; p.explode = true ; } // repeated keys
        return p ;
    }) ;
}

function _responses(parser:TSParser|null):TSDictionary {
    const success:TSDictionary = { description:'Successful response' } ;
    if ($ok(parser)) { success.content = { 'application/json':{ schema:$jsonSchema(parser, { output:true }) } } ; }
    return {
        '200':success,
        'default':{ description:'Error response', content:{ 'application/json':{ schema:{ $ref:'#/components/schemas/TSServerError' } } } }
    } ;
}
