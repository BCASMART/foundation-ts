import * as http from "http"; // NOSONAR: no 'node:' prefix for webpack 5

import { Nullable, TSDataLike, TSDictionary } from "./types";

// core imports
import { $ok, $value } from "./core";
import { $string } from "./stringcore";
import { TSError } from "./tserrors";

// other foundation imports
import { $isdataobject } from "./commons";
import { $uint8ArrayFromDataLike } from "./data";
import { TSURL } from "./tsurl";
import { Resp, Verb } from "./tsrequest";
import { TSLeafNode, TSNode, TSParser, TSParserOptions } from "./tsparser" ;
import type { TSServer } from "./tsserver";


export interface TSServerRequest {
    message:http.IncomingMessage      // Node object
    method:Verb,                      // request method
    url:TSURL,                        // request url
    parameters:TSDictionary,          // a key-value parametric path dictionary
    query:TSDictionary,               // a key-value query dictionary
    body: any,
}

export class TSServerResponse 
{
    constructor(public response:http.ServerResponse, public responseParser:Nullable<TSParser>) {}
    
    public setHeader(name: string, value: number | string | ReadonlyArray<string>): this { this.response.setHeader(name, value) ; return this ; }

    public returnData(data:Nullable<TSDataLike>):void ;
    public returnData(data:Nullable<TSDataLike>, statusOrType:Resp|string):void ;
    public returnData(data:Nullable<TSDataLike>, type:string, status:Resp):void ;
    public returnData():void { _returnData(this, arguments) ; }

    public returnString(s:Nullable<string>):void ;
    public returnString(s:Nullable<string>, statusOrType:Resp|string):void ;
    public returnString(s:Nullable<string>, type:string, status:Resp):void ;
    public returnString():void { _returnString(this, arguments) ; }

    public returnObject(v:any):void ; 
    public returnObject(v:any, statusOrType:Resp|string):void ; 
    public returnObject(v:any, type:string, status:Resp):void ;
    public returnObject():void { _returnObject(this, arguments) ; }

    public returnEmpty(status:Resp = Resp.NoContent):void 
    { this.response.writeHead(status) ; this.response.end() ; }

    public returnError(jsonErrorDescriptionOrStatus:Nullable<object>|Resp):void ;
    public returnError(jsonErrorDescription:Nullable<object>, status:Resp):void ;
    public returnError():void { _returnError(this, arguments) ; }

}

export type TSEndPointController = (req:TSServerRequest, resp:TSServerResponse, context?:TSDictionary) => Promise<void> ;

/**
 * Middlewares of the end points (see TSServerOptions.before/after and TSEndPoint.before/after).
 * They are called in this order: global before hooks, end point before hooks, controller, 
 * end point after hooks, global after hooks.
 *
 * A before hook is called before the query and the body are parsed and validated: req.query is {} and 
 * req.body is undefined (the raw query is in req.url.searchParams, the body is still in the req.message 
 * stream, which must not be read by the hook). The path parameters are already validated in req.parameters.
 * It stops the processing (the next before hooks and the controller are not called) when it returns false 
 * or sends a response itself (eg. a 401). Returning false without sending a response gives an empty 403 response.
 * A before hook which throws is handled like a controller error (error response with the TSError status).
 *
 * An after hook is called after the controller, after a before hook did stop the processing or after an 
 * error (given as the error argument, the error response being already sent). It is made for observation
 * (logs, timing, metrics): the response may already be sent and the after hooks cannot change its body.
 * An after hook which throws is logged by the server logger and does not change the response.
 *
 * The hooks and the controller receive the same per request context: a shallow copy of the end point 
 * context (or an empty dictionary), that the before hooks may enrich for the controller (eg. with an 
 * authenticated user). Without any hook, the controller receives the end point context itself, as before.
 */
export type TSServerBeforeHook = (req:TSServerRequest, resp:TSServerResponse, context:TSDictionary) => Promise<boolean|void> ;
export type TSServerAfterHook = (req:TSServerRequest, resp:TSServerResponse, context:TSDictionary, error?:any) => Promise<void> ;

export interface TSEndPoint {
    controller:TSEndPointController ;
    query?: {[key: string]: TSLeafNode }  | null ;
    body?:TSNode | null ;
    response?:TSNode | null ;
    context?:TSDictionary | null ;
    before?:TSServerBeforeHook | TSServerBeforeHook[] | null ;
    after?:TSServerAfterHook | TSServerAfterHook[] | null ;
    // documentation fields, only used by the OpenAPI generation (see tsopenapi.ts)
    summary?:string | null ;
    description?:string | null ;
    tags?:string[] | null ;
    operationId?:string | null ;
    deprecated?:boolean | null ;
}

/** 
 * TSEndpointsDefinition is used to define what kind of end-point we
 * have on a specific url :
 * 1) a unique controller on a GET method: use a TSEndPointController
 * 2) a unique end point on a  GET method: use a TSEndPoint
 * 3) several methods (GET, POST, ...): use [key in Verb]?: TSEndPoint|TSEndPointController; }
 *    which is a dictionary with the method as a key and a TSEndPointController or TSEndoint
 *    as the endpoint definition
*/
export type TSEndPointsDefinitionDictionary = { [key in Verb]?: TSEndPoint | TSEndPointController; } ;
export type TSEndpointsDefinition = TSEndPointsDefinitionDictionary | TSEndPoint | TSEndPointController ;



// response of OPTIONS preflights requests
export interface TSPreflightResponse {
    allowedOrigin?: string  | null ; // if not set or empty, allowed origin is '*'
    allowedMethods?: string|string[] | null ; // allowed methods. if not set or '*', all Verb union
    allowedHeaders?: string|string[] | null ; // if not set '*'
    timeout?:number | null ; // max age value in seconds
    // if not set or 0 or >= 86400 (1 day) the response is valid 1 day. if duration > 0 and duration < 10, duration = 10 
}

// Preflight controller functions are activated when reciving a preflight OPTIONS request
// if the response is null or undefined, the preflight request returns an error
export type TSPreflightController = (url:TSURL, headers:http.IncomingHttpHeaders, res:http.ServerResponse) => Promise<Nullable<TSPreflightResponse>> ; 

export enum TSServerStartStatus {
    AlreadyRunning = 0,
    HTTP = 1,
    HTTPS = 2
}
export type TSResourceMimeChecker = (extension:Nullable<string>) => Nullable<string> ;

export interface TSWebSiteDefinition {
    folder:string ;
    mimeChecker?:TSResourceMimeChecker|null ;
    maxCacheSize?:number|null,
    maxCachedFileSize?:number|null,
    maxCachedFiles?:number|null,
    maxBlacklistedFiles?:number|null,
    blacklistDuration?:number|null, // seconds during which a missing file is not looked for again (default 60)
    cacheControl?:string|null       // the Cache-Control header of the files (default 'no-cache': the browsers revalidate 
                                    // them with conditional requests answered by 304). null or '' sends no header
}

export type TSServerLogger = (type:TSServerLogType, messages:string, server?: TSServer, req?: http.IncomingMessage) => Promise<void> ;

export enum TSServerLogType {
    Developer = 'Dev',
    Log       = 'Info',
    Warning   = 'Warning',
    Error     = 'Error'
} ;

export enum TSServerErrorCodes {
    MissingMimeType = 10000,
    UnknownMethod = 10001,
    ResourceNotFound = 10002,
    MethodNotImplemented = 10003,
    InnaccessibleRoot = 10004,
    BadParameter = 10005,
    BadQueryStructure = 10006,
    BadBodyStructure = 10007,
    MissingBody = 10008,
    BadResponseStructure = 10009,
    ForbiddenDataResponse = 10010,
    BadJSONBody = 10011,
    BadEndPointPath = 10012
}

// ================= private functions =======================
function _returnString(r:TSServerResponse, args:ArrayLike<any>) {
    _statusAndType(r, 'returnString', 'text/plain', args) ;
    r.response.end($value($string(args[0]), '')) ;
}

function _returnData(r:TSServerResponse, args:ArrayLike<any>) {
    _statusAndType(r, 'returnData', 'application/octet-stream', args) ;
    r.response.end(_compatibleData(args[0])) ;
}

function _returnObject(r:TSServerResponse, args:ArrayLike<any>) {
    let v = args[0] ;
    if ($isdataobject(v)) { 
        TSError.throw('TSServerResponse.returnObject() : Impossible to return data as object response', {
            serverError:TSServerErrorCodes.ForbiddenDataResponse
        }) ; 
    }
    if ($ok(r.responseParser)) {
        const opts:TSParserOptions = { errors:[], context:'json' }
        if (!r.responseParser.validate(v, opts)) { 
            TSError.throw('TSServerResponse.returnObject(): Invalid structured response', { 
                errors: opts.errors,
                serverError:TSServerErrorCodes.BadResponseStructure
            }) ; 
        }
        v = r.responseParser.rawEncode(v, opts) ;
    } 
    _statusAndType(r, 'returnObject', 'application/json', args) ;
    r.response.end(JSON.stringify(v, undefined, 2)) ;
}

function _returnError(r:TSServerResponse, args:ArrayLike<any>) {
    if (args.length > 2) {
        TSError.throw('TSServerResponse.returnError() : Bad arguments') ;
    }
    let v:any = undefined ;
    let status = Resp.InternalError ;
    switch (args.length) {
        case 0: r.returnEmpty(status) ; return ;
        case 1:
            if (typeof args[0] === 'number') { r.returnEmpty(args[0] as Resp) ; return ;}
            v = args[0] ;
            break ;
        case 2:
            v = args[0] ;
            status = args[1] as Resp ;
            break ;
        default: 
            TSError.throw('TSServerResponse.returnError() : Bad arguments') ;
    }

    r.response.writeHead(status, { 'Content-Type': 'application/json' }) ;
    r.response.end(JSON.stringify(v, undefined, 2)) ;
}

function _statusAndType(r:TSServerResponse, fn:string, defaultType:string, args:ArrayLike<any>) {
    let status = Resp.OK ;
    let type = defaultType ;
    switch (args.length) {
        case 1: break ;
        case 2:
            // the second argument is either a content type or a status
            if (typeof args[1] === 'string') { type = args[1] ; }
            else { status = args[1] as Resp ; }
            break ;
        case 3:
            type = args[1] as string ;
            status = args[2] as Resp ;
            break ;
        default: 
            TSError.throw(`TSServerResponse.${fn}() : Bad arguments`) ;
    }
    r.response.writeHead(status, { 'Content-Type': type }) ;
}

function _compatibleData(data:Nullable<TSDataLike>):Uint8Array
{ return $ok(data) ? $uint8ArrayFromDataLike(data!) : new Uint8Array() ; }

