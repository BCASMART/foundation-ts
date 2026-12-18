import type { Stats } from 'fs'; // NOSONAR: no 'node:' prefix for webpack 5

import { Nullable, StringDictionary, UINT32_MAX, uint32 } from "./types";

// core imports
import { $isstring, $isunsigned, $ok, $strlen, $value } from "./core";
import { TSError } from "./tserrors";

// other foundation imports
import { join, resolve, sep } from 'path'; // NOSONAR: no 'node:' prefix for webpack 5
import { $ext, $isdirectory, $readBuffer, $stats } from "./fs";
import { TSCache } from "./tscache";
import { TSResourceMimeChecker, TSWebSiteDefinition } from "./tsserver_types";

// a static file with its validators
/** @internal */
export interface TSStaticResource {
    content:Buffer ;
    type:string ;
    etag:string ;
    lastModified:string ;   // the modification date in HTTP-date format
    mtime:number ;          // the modification date in ms from Epoch
}

// a read file with the size and the modification date it had on disk when it was read
interface TSStaticFile {
    content:Buffer ;
    size:number ;
    mtime:number ;
}

/** @internal */
export class TSStaticWebsite {
    public readonly uri:string ;
    public readonly folder:string ;
    public readonly cacheControl:string|null ;  // the Cache-Control header sent with the files. null: no header

    private readonly _root:string ;       // the absolute folder path, ending with a separator

    private readonly _maxCachedFileSize:uint32 ;

    // the least recently used files are evicted when the cache is full. undefined: no cache
    // a cached file is read again when its size or its modification date changed on disk
    private readonly _cache?:TSCache<string, TSStaticFile> ;
    // the missing files, which are not looked for again during blacklistDuration. undefined: no blacklist
    private readonly _blacklisted?:TSCache<string, true> ;

    private readonly _mimeChecker:TSResourceMimeChecker ;

    constructor(uri:string, definition:TSWebSiteDefinition|string) {
        const def = $isstring(definition) ? { folder:definition } : definition ;
        if (!$strlen(uri)) { 
            TSError.throw(`TSStaticWebsite.constructor(): url not defined for folder '${def.folder}'`, { uri:uri, ...def }) ; 
        }
        if (!$isdirectory(def.folder)) { 
            TSError.throw(`TSStaticWebsite.constructor(): website ${uri} root folder ${def.folder} was not found on disk.`, { uri:uri, ...def }) ;
        }

        this.uri = uri.toLowerCase() ;
        this.folder = def.folder ;
        this.cacheControl = _cacheControl(def.cacheControl) ;
        const root = resolve(def.folder) ;
        this._root = root.endsWith(sep) ? root : root + sep ;

        const maxCacheSize        = _uint32v(def.maxCacheSize, 128 * 1024 * 1024) ;
        const maxCachedFiles      = _uint32v(def.maxCachedFiles, 10000) ;
        const maxBlacklistedFiles = _uint32v(def.maxBlacklistedFiles, 50000) ;
        const blacklistDuration   = _uint32v(def.blacklistDuration, 60) ;
        this._maxCachedFileSize   = _uint32v(def.maxCachedFileSize, 256*1024) ;

        // a 0 limit disables the cache or the blacklist, as before
        if (maxCacheSize > 0 && maxCachedFiles > 0 && this._maxCachedFileSize > 0) {
            this._cache = new TSCache<string, TSStaticFile>({ maxCount:maxCachedFiles, maxSize:maxCacheSize, sizeOf:(f) => f.content.length }) ;
        }
        if (maxBlacklistedFiles > 0 && blacklistDuration > 0) {
            this._blacklisted = new TSCache<string, true>({ maxCount:maxBlacklistedFiles, ttl:blacklistDuration }) ;
        }

        this._mimeChecker = $value(def.mimeChecker, (s:Nullable<string>): Nullable<string> => {
            return $strlen(s) ? TSStaticWebsite.__TSServerStandardsTypes[s!] : s ;
        }) ;
    }

    // returns the resource content (if found) and its mime type (if the uri belongs to this website)
    public getStaticResource(uri:string):[Nullable<Buffer>, string] {
        const [file, type] = this._lookup(uri) ;
        return [file?.content, type] ;
    }

    // returns the resource with its validators if it is a file of this website
    public staticResource(uri:string):TSStaticResource|undefined {
        const [file, type] = this._lookup(uri) ;
        if (!$ok(file)) { return undefined ; }
        return { 
            content:file!.content, 
            type:type, 
            etag:_etag(file!), 
            lastModified:new Date(file!.mtime).toUTCString(), 
            mtime:file!.mtime 
        } ;
    }

    // the headers sent with the resource, in a 200 or a 304 response
    public validatorHeaders(r:TSStaticResource):StringDictionary {
        const ret:StringDictionary = { 'ETag':r.etag, 'Last-Modified':r.lastModified } ;
        if ($ok(this.cacheControl)) { ret['Cache-Control'] = this.cacheControl! ; }
        return ret ;
    }

    // true if a conditional GET request must be answered by a 304 (Not Modified) response.
    // As specified by RFC 9110, If-Modified-Since is ignored when there is an If-None-Match header
    public static isNotModified(r:TSStaticResource, ifNoneMatch:Nullable<string>, ifModifiedSince:Nullable<string>):boolean {
        if ($strlen(ifNoneMatch)) { return _etagMatches(r.etag, ifNoneMatch!) ; }
        if (!$strlen(ifModifiedSince)) { return false ; }
        const since = Date.parse(ifModifiedSince!) ;
        // the HTTP dates have a second precision
        return !Number.isNaN(since) && Math.floor(r.mtime / 1000) * 1000 <= since ;
    }

    // returns the file (if found) and its mime type (if the uri belongs to this website)
    private _lookup(uri:string):[TSStaticFile|undefined, string] {
        const lcUri = uri.toLowerCase() ;
        if (!lcUri.startsWith(this.uri)) { return [undefined, ''] ; }
        const type = $value(this._mimeChecker($ext(lcUri)), '') ;
        if (!type.length) { return [undefined, type] ; }
        return [this._resource(uri.slice(this.uri.length)), type] ;
    }

    // returns the cached file if it did not change on disk or reads it, caching it or blacklisting its path
    private _resource(path:string):TSStaticFile|undefined {
        const file = this._filePath(path) ;
        if (!$ok(file) || this._blacklisted?.has(file!)) { return undefined ; }
        // the file is checked at each request: a modified file used to be served from the cache in its old version
        const stats = _fileStats(file!) ;
        if (!$ok(stats)) { return this._missing(file!) ; }
        const cached = this._cache?.get(file!) ;
        if ($ok(cached) && cached!.mtime === stats!.mtimeMs && cached!.size === stats!.size) { return cached ; }
        return this._readFile(file!, stats!) ;
    }

    // returns the absolute path of the file or undefined if it is not inside the website folder
    private _filePath(path:string):string|undefined {
        // the request path is percent-encoded (eg. 'caf%C3%A9.html' for 'café.html'): it is decoded before 
        // looking for the file (it used to be searched as is, so names with spaces or accents were never found).
        // The decoding must be done before the following check ('%2e%2e/' is '../')
        const decoded = _decodedPath(path) ;
        if (!$ok(decoded)) { return undefined ; }
        // the '..' segments are resolved here: a file outside the website folder is never served
        const file = resolve(join(this._root, decoded)) ;
        return file.startsWith(this._root) ? file : undefined ;
    }

    // reads the file and caches it, replacing its outdated version if any
    private _readFile(file:string, stats:Stats):TSStaticFile|undefined {
        const buf = $readBuffer(file) ;
        if (!$ok(buf)) { return this._missing(file) ; }
        const ret:TSStaticFile = { content:buf, size:stats.size, mtime:stats.mtimeMs } ;
        if (buf.length <= this._maxCachedFileSize) { this._cache?.set(file, ret) ; }
        else { this._cache?.delete(file) ; }
        return ret ;
    }

    // a missing (or removed) file is not cached anymore and is blacklisted
    private _missing(file:string):undefined {
        this._cache?.delete(file) ;
        this._blacklisted?.set(file, true) ; 
        return undefined ;
    }

    // removes the expired blacklisted files (both caches are bounded and also remove them lazily)
    public clearCaches() { this._blacklisted?.removeExpired() ; }

    private static readonly __TSServerStandardsTypes:StringDictionary = {
        'html': 'text/html',        
        'htm':  'text/html',
        'css':  'text/css',
        'js':   'text/javascript',
        'svg':  'image/svg+xml',    
        'svgz': 'image/svg+xml',
        'jpeg': 'image/jpeg',       
        'jpg':  'image/jpeg',
        'png':  'image/png',
        'gif':  'image/gif',
        'ico':  'image/x-icon',
        'pdf':  'application/pdf'
    } ;


}

// the stats of a regular file, undefined if it is missing, not a file or not accessible
function _fileStats(file:string):Stats|undefined {
    let stats:Nullable<Stats> ;
    try { stats = $stats(file) ; }
    catch { return undefined ; }
    return stats?.isFile() ? stats : undefined ;
}

// a weak validator: it is built from the size and the modification date (in µs) of the file, not from its content
function _etag(f:TSStaticFile):string {
    return `W/"${f.size.toString(16)}-${Math.floor(f.mtime * 1000).toString(16)}"` ;
}

// the weak comparison of RFC 9110: the 'W/' prefixes are ignored. '*' matches any existing file
function _etagMatches(etag:string, ifNoneMatch:string):boolean {
    const opaque = _opaqueTag(etag) ;
    return ifNoneMatch.split(',').some(t => {
        const tag = t.trim() ;
        return tag === '*' || _opaqueTag(tag) === opaque ;
    }) ;
}

function _opaqueTag(tag:string):string { return tag.startsWith('W/') ? tag.slice(2) : tag ; }

function _cacheControl(v:Nullable<string>):string|null {
    if (v === undefined) { return 'no-cache' ; }
    return $strlen(v) ? v! : null ;
}

// returns undefined for a malformed percent-encoding (eg. '%ZZ') or a NUL character
function _decodedPath(path:string):string|undefined {
    let ret:string ;
    try { ret = decodeURIComponent(path) ; }
    catch { return undefined ; }
    return ret.includes('\0') ? undefined : ret ;
}

function _uint32v(v:Nullable<number>, defaultValue:number):uint32 {
    return ($ok(v) && $isunsigned(v, UINT32_MAX) ? v : defaultValue) as uint32 ;
}