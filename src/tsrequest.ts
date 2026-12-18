import { Nullable, Resp, RespType, StringDictionary, TIMER_MAX_DELAY, TSDataLike, TSDictionary, UINT8_MAX } from './types';

// core imports
import { $tounsigned } from './numbercore';
import { $string } from './stringcore';
import { $ftrim, $isarray, $ismethod, $isnumber, $issafekey, $isstring, $isunsigned, $length, $ok, $strlen, __isBlob } from './core';
import { TSError, TSUniqueError } from './tserrors';
import { $declareMethods } from "./object";

// other foundation imports
import { $jsonparse, $timeout } from './utils';
import { $encodeBase64, __encodeBase64 } from './data';
import { TSData } from './tsdata';
import { TSURL, __absoluteURLRegex } from './tsurl';
import { $map } from './array';
import { $charset, EncodingOrCharset, TSCharset } from './tscharset';
import { $iscollection } from './tsobject'


export function $basicauth(login:string, pwd:string, encoding?:Nullable<EncodingOrCharset>) : string
{
    // if we have password with accents, we need to manage charset. Since the new RFC 7617
    // we should analyse WWW-Authenticate header returned by the server to know wich charset
    // to use but since 2018 all browsers will usually default to UTF-8 if a user enters non-ASCII characters 
    // for username or password. So our default is UTF8 (its also $charset() function default).

	return 'Basic ' + $encodeBase64(`${login}:${pwd}`, $charset(encoding)) ;
}

export function $barerauth(base64StringOrData:string|TSDataLike) : string
{ return _bearerAuth('$barerauth()', base64StringOrData) ; }

// fn is the name reported for a plain array element which is not a byte
function _bearerAuth(fn:string, base64StringOrData:string|TSDataLike) : string
{
    // there's no charset in bareauth. Tokens are considered as ASCII strings
    const tok = $isstring(base64StringOrData) ? base64StringOrData : __encodeBase64(fn, base64StringOrData, false) ;
	return `Bearer ${tok}` ;
}

// this method removes null or undefined values from a query
// if a query value is an array, a collection or a Set, it will be enumerated
export function $query(baseURL:string, query:TSDictionary) : string {
    let params = new URLSearchParams() ;
        
    for (let [key, value] of Object.entries(query)) {
        key = $ftrim(key) ;
        if (key.length && $ok(value)) {
            if ($iscollection(value)) { value = value.getItems() ; }
            if ($isarray(value) || value instanceof Set) { _appendUniqueQueryValues(params, key, value as Iterable<any>) ; }
            else { params.append(key, $string(value)) ; }
        }
    }

    const s = params.toString() ;
    if (!$strlen(s)) { return baseURL ; }

    // new parameters are appended to the existing query (if any), before the fragment (if any)
    const hash = baseURL.indexOf('#') ;
    const base = hash < 0 ? baseURL : baseURL.slice(0, hash) ;
    return base + _querySeparator(base) + s + (hash < 0 ? '' : baseURL.slice(hash)) ;
}

function _querySeparator(base:string) : string {
    if (!base.includes('?')) { return '?' ; }
    return base.endsWith('?') || base.endsWith('&') ? '' : '&' ;
}

function _appendUniqueQueryValues(params:URLSearchParams, key:string, values:Iterable<any>) {
    let uniques = new Set<string>() ; // we don't want to add the same value twice
    for (let v of values) {
        if ($ok(v)) { 
            v = $string(v) ; 
            if (!uniques.has(v)) {
                uniques.add(v) ;
                params.append(key, v) ; 
            }
        }
    }
}

// Resp and RespType are declared in types.ts (a module without any run time import) so that
// tserrors.ts can use Resp without loading tsrequest.ts ; they are re-exported here unchanged.
export { Resp, RespType } ;

export enum Verb {
	Get = 'GET',
	Post = 'POST',
	Put = 'PUT',
	Delete = 'DELETE',
	Patch = 'PATCH'
}

export type TSRequestHeaders = { [key:string]: string | string[] | number } ;
export type TSResponseHeaders = Headers ;
export type TSRequestAuth = { login:string, password:string, encoding?:EncodingOrCharset|null } ;

export type TSResponseType = Nullable<object | string | number | boolean | ReadableStream> ;
export interface TSResponse {
    status:Resp,
    response:TSResponseType,
    headers:TSResponseHeaders
    statusDescription?:string ;
} ;

export type TSRequestOptionsAuth = TSRequestAuth|string|TSDataLike ;
export interface TSRequestOptions {
    headers?:TSRequestHeaders | null ;
    timeout?:number | null ;
    managesCredentials?:boolean | null ;
    auth?:TSRequestOptionsAuth | null ;  // if TSDataLike, we need to convert it to base64
    keepsTrailingSlash?:boolean | null ; // false by default: the final '/' of the request URLs is removed
}

export class TSRequest {
    public static readonly DefaultURL = 'http://localhost/' ;
	public token:string = '' ;
	public basicAuth:string = '' ;
	public defaultTimeOut = 1000 ;
    public commonHeaders:TSRequestHeaders={} ;
    // false by default: the final '/' of the request URLs is removed. If true, the URL path is the one given
    // by the caller: only the '/' added by TSURL.compose() to an empty relative URL is removed
    public keepsTrailingSlash = false ;

    private _baseURL:string = TSRequest.DefaultURL ;
    private _managesCredential:boolean = false ;

    public constructor(baseURL:string='', opts?:Nullable<TSRequestOptions>) {
        if (!$ok(opts)) { opts = {}; }
        this.baseURL = baseURL ;
        this.commonHeaders= $ok(opts?.headers) ? _standardHeaders(opts.headers!) : {} ;
		
        if (opts.auth instanceof ArrayBuffer || opts.auth instanceof Uint8Array /* covers Buffer */ || opts.auth instanceof TSData || $isstring(opts.auth)) {
            this.setToken(opts.auth as TSDataLike | string) ;
        }
        else if ($isarray(opts.auth)) {
            for (let v of opts.auth as any[]) {
                if (!$isunsigned(v, UINT8_MAX)) {
                    TSError.throw('TSRequest.constructor(): malformed authentification token', { baseURL:baseURL, options:opts}) ;
                }
            } 
            this.setToken(opts.auth as TSDataLike) ;
        }
        else if ($ok(opts.auth)) {
            this.setAuth(opts.auth as TSRequestAuth) ;
        }

        _checkTimeout('TSRequest.constructor(): if set, timeout option', opts.timeout, { baseURL:baseURL, options:opts}) ;
        
		const commonTimeout = $tounsigned(opts.timeout) ;
		if (commonTimeout > 0) { this.defaultTimeOut = commonTimeout ; }
        this._managesCredential = !!opts.managesCredentials ;
        this.keepsTrailingSlash = !!opts.keepsTrailingSlash ;
        this._baseURL = baseURL.length > 0 ? baseURL : TSRequest.DefaultURL ;
        // this._resetChannel() ;
	} 
    public get baseURL():string { return this._baseURL ; }
    public set baseURL(s:string) {
        if (!s.length) { s = TSRequest.DefaultURL ; }
        if (s !== this._baseURL) {
            this._baseURL = s ;
            // this._resetChannel() ;
        }
    } 

    public get managesCredential():boolean { return this._managesCredential ; }
    public set managesCredential(flag:boolean) {this._managesCredential = !!flag ; }

	public setAuth(auth?:Nullable<TSRequestAuth>) {
		if ($ok(auth) && $strlen(auth!.login)) {
			this.basicAuth = $basicauth(auth!.login, auth!.password, auth!.encoding) ;
		}
		else { 
			this.basicAuth = '' ;
		}
	}

    // if you pass a string it's a base64string. If you pass a data, it is converted to base64
	public setToken(token?:Nullable<string|TSDataLike>) {
		this.token = $length(token) ? _bearerAuth('TSRequest.setToken()', token!) : '' ;
	}

    // we keep this method for backward compatibility
	public async request(
		relativeURL:string, 
		method?:Verb, 
		responseType?:RespType, 
		statuses:number[] = [200], 
		body?:Nullable<BodyInit|TSData|number|boolean|object>, 
		suplHeaders?:TSRequestHeaders,
		timeout?:number
	) : Promise<[TSResponseType, number]> 
    {
        const resp = await this.req(relativeURL, method, responseType, body, suplHeaders, timeout) ;
        return [statuses.includes(resp.status) ? resp.response : null, resp.status] ;
    }

	public async req(
		relativeURL:string, 
		method:Verb = Verb.Get, 
		responseType:RespType = RespType.Json, 
		body:Nullable<BodyInit|TSData|number|boolean|object>=null, 
		suplHeaders:TSRequestHeaders={},
		timeout?:number
	) : Promise<TSResponse> 
	{
        // commonHeaders is already normalised (done once, in the constructor) ;
        // suplHeaders is merged in raw and normalised in the single pass _finalHeaders()
        // already does — no need to normalise it a second time before merging. Object
        // spread still lets suplHeaders win over commonHeaders on the same header,
        // whatever casing either one used : _finalHeaders() normalises every key as it
        // writes into the result, so the later (suplHeaders) entry is what survives.
        const requestHeaders:StringDictionary = _finalHeaders({ ...this.commonHeaders, ...suplHeaders }) ;
        const config:RequestInit = {
            method:method,
            headers:requestHeaders,
            cache:"no-cache",
            redirect:"follow",
            keepalive:false
        } ;

        if (this.managesCredential) {
            config.credentials = 'include' ;
        }
		if ($strlen(this.token)) {
			requestHeaders!['Authorization'] = this.token! ;
		}
		else if ($strlen(this.basicAuth)) {
			requestHeaders!['Authorization'] = this.basicAuth! ;
		}
        const errorInfo = { 
            relativeURL:relativeURL, 
            method:method, 
            responseType:responseType, 
            body:body,
            suplHeaders:suplHeaders,
            timeout:timeout
        } ;
        // an absolute URL (with a scheme, eg. 'https://host/path') is used as it is, like fetch() or new URL() do:
        // it used to be appended to the base URL (eg. 'http://localhost/https://host/path')
        const rel = $string(relativeURL) ;
        let finalURL = (__absoluteURLRegex.test(rel) ? TSURL.url(rel) : TSURL.compose(this.baseURL, rel))?.href as Nullable<string> ;
        if (!$ok(finalURL)) {
            TSError.throw('TSRequest.req(): impossible to compose base URL and relativeURL', errorInfo) ; 
        }
        if ($strlen(finalURL) > 1 && finalURL?.endsWith('/') && !this._keepsTrailingSlashOf($string(relativeURL))) { finalURL = finalURL.slice(0, -1) ; }

        _setRequestBody(config, requestHeaders, body, errorInfo) ;
        // checked before the network is used, like the other parameters (fetch() used to throw a TypeError)
        const upperMethod = $string(method).toUpperCase() ;
        if ($ok(config.body) && (upperMethod === Verb.Get || upperMethod === 'HEAD')) {
            TSError.throw(`TSRequest.req(): a ${upperMethod} request cannot have a body`, errorInfo) ;
        }

        _checkTimeout('TSRequest.req(): if set, timeout parameter', timeout, errorInfo) ;

		timeout = $tounsigned(timeout) ;
		if (!timeout) { timeout = this.defaultTimeOut ; }
		let ret = null ;
		let status = 0 ;
        let headers:TSResponseHeaders = new Headers() ;
        
        _maySetAccept(requestHeaders, responseType) ;
        _maySetHeader(requestHeaders, 'connection', 'close') ;

		const timeoutError = TSUniqueError.timeoutError() ;
		try {
			const resp = await $timeout(fetch(finalURL!, config), timeout, timeoutError) ;
            if ($ok(resp)) {
                const response:Response = resp ;
                status = response.status ;
                headers = response.headers ;
                ret = await _responseContent(response, responseType) ;
            }
		}
		catch (e:any) {
            ret = null ;
            status = _fetchErrorStatus(e, timeoutError) ; // throws e if this is not a known error
		}
		return { status:status, response:ret, headers:headers}  ;
	}

    // ============== private methods ======================
    // with keepsTrailingSlash, a final '/' is kept if the caller wrote it: at the end of the relative URL,
    // or at the end of the base URL when the relative URL is empty
    private _keepsTrailingSlashOf(relativeURL:string):boolean {
        if (!this.keepsTrailingSlash) { return false ; }
        // an absolute URL keeps its own final '/' only (the one TSURL adds to a bare host is removed)
        if (__absoluteURLRegex.test(relativeURL)) { return relativeURL.endsWith('/') ; }
        return relativeURL.length ? relativeURL.endsWith('/') : this.baseURL.endsWith('/') ;
    }

    /* private _resetChannel() {
        this._channel = axios.create({baseURL:this._baseURL, withCredentials:!!this._managesCredential}) ;
    } */

}

type RequestBodyValue = BodyInit|TSData|number|boolean|object ;

// a null or undefined timeout is not checked
function _checkTimeout(prefix:string, timeout:Nullable<number>, info:TSDictionary) {
    if ($ok(timeout) && timeout! < 0) { TSError.throw(`${prefix} should be positive or 0`, info) ; }
    if ($ok(timeout) && timeout! > TIMER_MAX_DELAY) { TSError.throw(`${prefix} must not exceed ${TIMER_MAX_DELAY} ms`, info) ; }
}

function _setRequestBody(config:RequestInit, requestHeaders:StringDictionary, body:Nullable<RequestBodyValue>, errorInfo:TSDictionary) {
    switch (typeof body) {
        case 'undefined': break ;
        case 'string': 
            // QUESTION: should we not JSON.stringify the string here ? Or do we consider in that case that the user should have done it before
            config.body = body ; 
            break ; 
        case 'number': 
        case 'boolean':
            config.body = JSON.stringify(body) ;
            _maySetContentType(requestHeaders, RequestBodyType.Json) ;        
            break ;
        case 'object':
            if (body !== null) { _setObjectRequestBody(config, requestHeaders, body) ; }
            break ;
        default:
            TSError.throw(`TSRequest.req(): impossible to send a ${typeof body} as a body`, errorInfo) ; 
    }
}

function _setObjectRequestBody(config:RequestInit, requestHeaders:StringDictionary, body:NonNullable<object>) {
    if (body instanceof TSData) { config.body = new Uint8Array(body.mutableBuffer) ; }
    else if (_isInstance(body, 'FormData') || body instanceof ArrayBuffer || ArrayBuffer.isView(body) || _isReadableStream(body) || __isBlob(body)) { config.body = body as BodyInit ; }
    else if (_isInstance(body, 'URLSearchParams')) { 
        config.body = body.toString() ;
        _maySetContentType(requestHeaders, RequestBodyType.UrlEncoded) ;
    } else {
        config.body = JSON.stringify(body) ;
        _maySetContentType(requestHeaders, RequestBodyType.Json) ;        
    }
}

// wa don't catch conversion errors because they should not occur and
// an occurence means a local error or a protocol discrepency between
// the server and the client
async function _responseContent(response:Response, responseType:RespType):Promise<TSResponseType> {
    switch (responseType) {
        case RespType.Buffer:
            return Buffer.from(await response.arrayBuffer()) ;
        case RespType.OptionalJson: {
            const text = $ftrim(await response.text());
            // here we consider that an empty body, meaning no body or a body with only whitespaces, 
            // is a valid response and we return null in that case
            return text.length ? $jsonparse(text) : null ;
        }
        case RespType.Json:
            // a response which is not JSON (eg. an HTML error page) gives a null content with its HTTP status
            // (response.json() used to throw a SyntaxError, so that the status was lost)
            return $jsonparse(await response.text()) ?? null ;
        case RespType.Stream:
            return response.body ;
        case RespType.String:
            return await response.text() ;
        default:
            return null ;
    }
}

// returns the status corresponding to a fetch error or throws the error
function _fetchErrorStatus(e:any, timeoutError:any):number {
    if (e === timeoutError) { return Resp.TimeOut ; }
    if ($isnumber(e?.statusCode)) { return e.statusCode ; }
    if ($isnumber(e?.status)) { return e.status ; }
    let code = (((e as TypeError)?.cause) as any)?.code ;
    if (!$strlen(code)) {
        code = $string(e?.code)
    }
    switch (code) {
        case 'ECONNREFUSED': 
        case 'DEPTH_ZERO_SELF_SIGNED_CERT':
            return Resp.Misdirected ; 
        case 'ECONNABORTED': case 'ETIMEDOUT': case 'ERR_PARSE_TIMEOUT':
            return Resp.TimeOut ;
        default:
            // all other errors must throw
            throw e ;
    }
}

function _maySetContentType(headers:StringDictionary, type:RequestBodyType){
    switch (type) {
        case RequestBodyType.Json:
            _maySetHeader(headers, 'Content-Type', 'application/json')
            break ;
        case RequestBodyType.UrlEncoded:
            _maySetHeader(headers, 'Content-Type', 'application/x-www-form-urlencoded')
            break ;
        default:
            break ;
    }
}

function _maySetAccept(headers:StringDictionary, type:RespType) {
    switch (type) {
        case RespType.Json:
            _maySetHeader(headers, 'Accept', 'application/json')
            break ;
        case RespType.String:
            _maySetHeader(headers, 'Accept', 'text/plain')
            break ;
        default:
            break ;
    }
}

// HTTP header names are plain ASCII tokens (RFC 7230) — .capitalize() (the
// Unicode letter/mark-aware routine, see C9) is real overkill here, and the
// same handful of names (Content-Type, Accept, Authorization, ...) recur on
// every single request, so a small cache turns every repeat into a lookup.
// Same contract as .capitalize() (only the first letter of each word — any
// run of letters right after a non-letter — is uppercased ; every other
// character, letter or not, is left exactly as given), just narrowed from
// Unicode letters to ASCII a-z/A-Z, which is all a header name can contain.
const _headerNameCache = new Map<string, string>() ;
function _capitalizeHeaderName(s:string):string {
    let ret = _headerNameCache.get(s) ;
    if ($ok(ret)) { return ret! ; }
    ret = '' ;
    let lastCharWasNotLetter = true ;
    for (let i = 0, n = s.length ; i < n ; i++) {
        const c = s[i] ;
        const code = s.codePointAt(i)! ;
        const isLetter = (code >= 0x41 && code <= 0x5a) || (code >= 0x61 && code <= 0x7a) ; // A-Z or a-z
        ret += (isLetter && lastCharWasNotLetter) ? c.toUpperCase() : c ;
        lastCharWasNotLetter = !isLetter ;
    }
    _headerNameCache.set(s, ret) ;
    return ret ;
}

function _maySetHeader(headers:StringDictionary, header:string, value:string) {
    header = _capitalizeHeaderName(header) ;
    if (!$strlen(headers[header]) && $strlen(value)) {
        headers[header] = value ;
    }
}

// v instanceof globalThis[className], false (without throwing) where this class does not exist
function _isInstance<K extends 'FormData'|'URLSearchParams'>(v:any, className:K):v is (K extends 'FormData' ? FormData : URLSearchParams) {
    const c = (globalThis as any)[className] ;
    return typeof c === 'function' && v instanceof c ;
}

function _isReadableStream(v:NonNullable<any>):boolean {
    return $ismethod(v, 'pipe') && $ismethod(v, '_read') ;
}

function _finalHeaders(headers:Nullable<TSRequestHeaders>):StringDictionary {
    const entries = $ok(headers) ? Object.entries(headers!) : [] ;
    const ret:StringDictionary = {} ;
    for (let [key, value] of entries) {
        ret[_capitalizeHeaderName(key)] = $isarray(value) ? (value as Array<string|number>).join(', ') : `${value}` ;
    }
    return ret ;
}

function _standardHeaders(headers:Nullable<TSRequestHeaders>):TSRequestHeaders {
    const entries = $ok(headers) ? Object.entries(headers!) : [] ;
    const ret:TSRequestHeaders = {} ;
    for (let [key, value] of entries) {
        ret[_capitalizeHeaderName(key)] = $isarray(value) ? $map(value, i => `${i}`) : `${value}` ;
    }
    return ret ;
}
enum RequestBodyType {
    Json = 0,
    UrlEncoded
} ;

declare global {
    export interface URLSearchParams {
        query:(this: URLSearchParams) => StringDictionary | null;
    }
}

if (typeof URLSearchParams === 'function') { // no URLSearchParams class in some engines (eg. QuickJS)
    $declareMethods(URLSearchParams, {
        query(this: URLSearchParams): StringDictionary | null {
            const ret:StringDictionary = {} ;
            let total = 0 ;
            // a repeated key keeps its last value: TSServer end points use the query parser
            // definition instead, to get arrays and to refuse repeated scalar parameters
            for (const [key, value] of this) {
                if (key.length > 0 && $issafekey(key)) { ret[key] = value ; total ++ ; } // see $issafekey()
            }
            return total > 0 ? ret : null ;
        },
    }) ;
}

export type TSMultipartEntry = string | Blob ;

/**
 * Generates a multipart/form-data body. Strings are sent as text fields, Blobs and Files 
 * as files, with their content unchanged. Like with a browser FormData, a File is sent 
 * with its name and a Blob with the name 'blob'. Other entries are skipped.
 * The request Content-Type should be `multipart/form-data; boundary=<boundary>`.
 * @returns the body bytes, or null if there is no entry to send
 */
export async function $generateMultiPartBody(dict:TSDictionary<TSMultipartEntry>, boundary:string):Promise<Uint8Array|null>
{
    const utf8 = TSCharset.utf8Charset() ;
    const parts:Uint8Array[] = [] ;
    for (const [key, value] of Object.entries(dict)) {
        if (!$isstring(value) && !__isBlob(value)) { continue ; } // File is a subclass of Blob
        parts.push(
            utf8.uint8ArrayFromString(_multipartHeaders(key, value, boundary)),
            // the blob content is sent unchanged (it used to be decoded as an UTF-8 text, which did corrupt binary files)
            $isstring(value) ? utf8.uint8ArrayFromString(value) : new Uint8Array(await value.arrayBuffer()), // NOSONAR: blobs read one by one in part order, parallel reads would gain nothing
            utf8.uint8ArrayFromString('\r\n')
        ) ;
    }
    if (!parts.length) { return null ; }
    parts.push(utf8.uint8ArrayFromString(`--${boundary}--\r\n`)) ;

    const ret = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)) ;
    let offset = 0 ;
    for (const p of parts) { ret.set(p, offset) ; offset += p.length ; }
    return ret ;
}

/**
 * @deprecated for binary files: a string cannot hold them, use $generateMultiPartBody() instead.
 * Text fields and text files give the same body as $generateMultiPartBody().
 */
export async function $generateMultiPartBodyString(dict:TSDictionary<TSMultipartEntry>, boundary:string):Promise<string|null>
{
    const body = await $generateMultiPartBody(dict, boundary) ;
    if (!$ok(body)) { return null ; }
    // a leading UTF-8 BOM is skipped (as the standard UTF-8 decoding does)
    const bom = body!.length >= 3 && body![0] === 0xEF && body![1] === 0xBB && body![2] === 0xBF ;
    return TSCharset.utf8Charset().stringFromBytes(body!, bom ? 3 : 0) ;
}

// a blob is sent as a file, with a file name: without it, it would be read as a text field
// (the file names used to be never sent)
function _multipartHeaders(key:string, value:TSMultipartEntry, boundary:string):string {
    let disposition = `Content-Disposition: form-data; name="${_multipartQuoted(key)}"` ;
    let type = 'text/plain' ;
    if (!$isstring(value)) {
        type = $strlen(value.type) ? value.type : 'application/octet-stream' ;
        const name = (value as any).name ;
        disposition += `; filename="${_multipartQuoted($isstring(name) ? name : 'blob')}"` ;
    }
    return `--${boundary}\r\n${disposition}\r\nContent-Type: ${type}\r\n\r\n` ;
}

// like browsers do (HTML standard): the quotes and line breaks of names are percent-encoded
function _multipartQuoted(s:string):string 
{ return s.replaceAll("\r", '%0D').replaceAll("\n", '%0A').replaceAll("\"", '%22') ; }
