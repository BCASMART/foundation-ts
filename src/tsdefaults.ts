import { continent, ContinentNames, Countries, country, Currencies, currency, language, Languages, NonNullFields, Nullable, StringDictionary, StringTranslation, TSDictionary } from "./types";

// core imports
import { $ftrim, $inbrowser, $isarray, $isobject, $issafekey, $isstring, $ok, $strlen, $value, $valueornull } from "./core";
import { __parsenv, type TSEnvOptions } from "./envcore";
import { $ascii, $strictascii } from "./stringcore";
import { TSError } from "./tserrors";
import { $deepFreeze, $freeze } from "./object";

// other foundation imports
import { $absolute, $isdirectory, $readBuffer, __setTmpDirectory, __tmpDirectory } from "./fs";
import { TSCountry } from "./tscountry";
import { $logterm } from "./utils";
import { $charset, EncodingOrCharset } from "./tscharset";

import localesList from './locales.json'

export type LocaleInfo = language|country|TSCountry|Locales ;
export interface Locales {
    names:StringTranslation;
    language: language,
    months:string[];
    monthsList?:string[]|null;
    shortMonths:string[];
    days:string[];
    ordinals?:string[]|null;
    daysList?:string[]|null;
    shortDays:string[];
    startingWeekDay:number;
    dateTimeFormat:string;
    datePartialTimeFormat:string;
    dateFormat:string;
    shortDateFormat:string;
    shortDateTimeFormat:string;
    shortDatePartialTimeFormat:string;
    timeFormat:string;
    partialTimeFormat:string;
    ampm:string[];
    continentNames:ContinentNames;
    currencies?:CurrenciesInfo|null;
    unitNames:TSDictionary<Array<string>>;
}

export interface UnitDefinition {
    singular:string ;
    plural:string ;
    unit:string ;
}

export interface DefaultsConfigurationOptions {
    encoding?:EncodingOrCharset|null ;
    debug?:boolean | null ;
    underscoreMax?:number | null ;
    variableMax?:number | null ;
}
export type StringTranslations = { [key in Languages]?:StringDictionary } ;
export type CurrenciesInfo = { [key in Currencies]?: { [key in Languages]?:Partial<CurrencyInfo> }} ;
export interface CurrencyInfo { 
    unit:string ; 
    units:string ; 
    subunit:string ; 
    subunits:string, 
    code?:string, 
    subcode?:string 
}
export class TSDefaults {
	private static __instance: TSDefaults ;
    // true only while the constructor loads the countries: TSCountry.__loadCountries() builds
    // its tables only then, so that an external call cannot load them with other locales
    private static __loadingCountries = false ;

    /** @internal — read by TSCountry.__loadCountries() */
    public static get __isLoadingCountries():boolean { return TSDefaults.__loadingCountries ; }

    /**
     * LOCALES (mostly date/time locales) are set in 8 common EEC languages
     * - english (en)
     * - french (fr),
     * - spanish (es),
     * - german (de),
     * - italian (it)
     * - portuguese (pt)
     * - dutch (nl)
     * - greeck (el)
     * 
     * This default management system is primarely meant to be used with EEC
     * countries. So we have the 27 countries of the EEC here + some other
     * to complete the panel of the european nations and some others like the US.
     *
     * The Locales objects are shared by the whole application (returned by reference by
     * locales() and $locales()): they are deeply frozen at load time.
     */
    private static readonly __locales = $deepFreeze(localesList as NonNullFields<Locales>[]) ;
    private _defaultLanguage:language ;
    private _defaultCurrency:currency ;
    private _defaultCountry:TSCountry ;

    private _values:TSDictionary = {} ;
    private _localizations:StringTranslations = {} ;
    private readonly _countriesMap:Map<string, country> ;
    private readonly _languagesMap:Map<string, language> ;
    private readonly _currenciesMap:Map<string, currency> ;
    private readonly _managedLocalesMap:Map<string, NonNullFields<Locales>> ;
    private readonly _managedLanguages:language[] ;

    private constructor() {        
        __tmpDirectory() ; // the temporary directory (owned by fs) is pinned when the defaults are created
        this._countriesMap = new Map<string,country>() ;
        Object.keys(Countries).forEach(e => this._countriesMap.set(e, e as country)) ;
        this._languagesMap = new Map<string,language>() ;
        Object.keys(Languages).forEach(e => this._languagesMap.set(e, e as language)) ;
        this._currenciesMap = new Map<string,currency>() ;
        Object.keys(Currencies).forEach(e => this._currenciesMap.set(e, e as currency)) ;
        this._managedLanguages = TSDefaults.__locales.map(loc => loc.language) ;

        let managedLocales = new Map<string, NonNullFields<Locales>>() ;
        TSDefaults.__locales.forEach ( loc => {
            managedLocales.set(loc.language, loc) ;
            this._managedLanguages.forEach(l => managedLocales.set($ascii(loc.names[l]!).toLowerCase(), loc)) ;
        }) ;
        
        this._managedLocalesMap = managedLocales ;
        TSDefaults.__loadingCountries = true ;
        try { TSCountry.__loadCountries(managedLocales, this._managedLanguages) ; }
        finally { TSDefaults.__loadingCountries = false ; }
        // the countries are loaded now: TSCountry.country() does not call TSDefaults.defaults() again
        const c = TSCountry.country(Countries.FR) ;
        if (!$ok(c)) { 
            TSError.throw(`Did not find country '${Countries.FR}' to be the default`) ;
        }
        this._defaultCountry = c!
        this._defaultCurrency = c!.currency ;
        this._defaultLanguage = c!.locales.language ;
	}
    
    public managedLanguages() : language[] { return [... this._managedLanguages] ; } // send a copy
    public managedLanguage(s?:Nullable<string>) : language | null {
        if (!$ok(s)) { return this.defaultLanguage ;}
        const v = $ascii($ftrim(s)).toLowerCase() ;
        const locales = this._managedLocalesMap.get(v) ;
        if ($ok(locales)) { return locales.language ; }
        return null ;
    }

    public continentName(cont:Nullable<continent>, lang?:Nullable<language>) : string | null {
        if (!$ok(cont)) { return null ; }
        const locales = this._managedLocalesMap.get($value(lang, this.defaultLanguage)) ;
        return $valueornull(locales?.continentNames[cont!]) ;
    }

    public country(s:Nullable<string>) : country | null {
        if ($ok(s) && !$isstring(s)) { return null ; }
        const v = $ascii($ftrim(s)).toUpperCase() ;
        const managedCountry = TSCountry.country(v) ;
        return $ok(managedCountry) ? managedCountry.alpha2Code : $valueornull(this._countriesMap.get(v)) ;
    }

    public language(s?:Nullable<TSCountry|string>) : language | null {
        if (!$ok(s)) { return this.defaultLanguage ;}
        if (s instanceof TSCountry) { return (s as TSCountry).language ; }
        const v = $ascii($ftrim(s)).toLowerCase() ;
        const locales = this._managedLocalesMap.get(v) ;
        return $ok(locales) ? locales.language : $valueornull(this._languagesMap.get(v)) ;
    }

    public currency(s?:Nullable<TSCountry|string>) : currency | null {
        if (!$ok(s)) { return this.defaultCurrency ;}
        if (s instanceof TSCountry) { return (s as TSCountry).currency ; }
        s = $ascii($ftrim(s)).toUpperCase() ;
        const c = TSCountry.country(s) ;
        return $ok(c) ? c.currency : $valueornull(this._currenciesMap.get(s)) ;
    }

    public addLocalizations(lang:language, loc:StringDictionary) {
        if (!this._managedLocalesMap.get(lang)) {
            TSError.throw(`Impossible to add localizations to non managed language '${lang}'`, { language:lang, localizations:loc }) ;
        }
        else if (!$isobject(loc)) {
            TSError.throw(`Impossible to add non string-dictionary localization to language '${lang}'`, { language:lang, localizations:loc }) ;
        }
        // the stored dictionary is a new frozen object (returned by reference by localizations()):
        // we never freeze the caller's object. A StringDictionary is flat (string values), so a
        // shallow freeze of our merged copy is enough (and does not freeze any nested object of the caller)
        let actualLocalization = this._localizations[lang] ;
        if (!$ok(actualLocalization)) { this._localizations[lang] = $freeze({...loc}) ; }
        else { this._localizations[lang] = $freeze({...actualLocalization, ...loc}) ; }
    }
    
    public localizations(locale:Nullable<TSCountry|string>) : StringDictionary {
        if (locale instanceof TSCountry) {
            return this._localizations[locale.language!] || {} ;
        }
        const loc = $ftrim(locale) ;
        if (loc.length) {
            const lang = this.language(loc) ;
            if ($ok(lang)) { return this._localizations[lang] || {} ; }

            // here we may have a country
            const c = TSCountry.country(loc) ;
            if ($ok(c)) {
                return this._localizations[c.language] || {} ;
            }
        }
        return {}
    }

    public locales(locale?:Nullable<TSCountry|string>):NonNullFields<Locales> {
        if (locale instanceof TSCountry) { return locale.locales ; }
        locale = $strictascii($ftrim(locale)) ;
        if ($strlen(locale) > 0) {
            const locales = this._managedLocalesMap.get(locale!.toLowerCase()) ;
            if ($ok(locales)) { return locales ; }

            // here we may have a country
            const c = TSCountry.country(locale) ;
            if ($ok(c)) { return c.locales ; }
        }
        return this._managedLocalesMap.get(this.defaultLanguage)! ;
    }
	
    public get defaultCountry() { return this._defaultCountry ; }
    
    // warning: setDefaultCountry DOES NOT CHANGE the default language NOR the default currency
    public setDefaultCountry(c:TSCountry):TSCountry {
        if ($ok(c)) { this._defaultCountry = c ; }
        return this._defaultCountry ;
    }
    
    public get defaultLanguage() { return this._defaultLanguage ; }
    public setDefaultLanguage(l:language):language {
        if ($ok(this._managedLocalesMap.get(l))) {
            this._defaultLanguage = l ;
        }
        return this._defaultLanguage ;
    }

    public get defaultCurrency() { return this._defaultCurrency ; }
    public setDefaultCurrency(c:currency):currency {
        if ($ok(this._currenciesMap.get(c))) {
            this._defaultCurrency = c ;
        }
        return this._defaultCurrency ;
    }
    
    public get tmpDirectory() {
        TSError.assertNotInBrowser('TSDefaults.tmpDirectory') ;
        return __tmpDirectory() ;
    }
    public setTmpDirectory(path:string) {
        TSError.assertNotInBrowser('TSDefaults.setTmpDirectory') ;
        if (!$isdirectory(path)) {
            TSError.throw('TSDefaults.setTmpDirectory(): bad path parameter', { path: path }) ;
        }    
        __setTmpDirectory(path) ;
    }

    // these 3 methods permits using software to store global values on unique Defaults instance
    public setValue(key:string, value:any) {
        if ($strlen(key) && $issafekey(key)) { // see $issafekey()
            if ($ok(value)) {
                this._values[key] = value ;
            }
            else if (Object.hasOwn(this._values, key)) {
                delete this._values[key] ;
            }
        }
    }

    public getValue(key:string):any { 
        if (!$issafekey(key)) { return undefined ; } // unsafe keys are never read, here or in process.env
        const v = Object.hasOwn(this._values, key) ? this._values[key] : undefined ; // only own properties, never inherited ones
        if ($ok(v)) { return v }
        return !$inbrowser() && $isobject(process) && $isobject(process.env) && Object.hasOwn(process.env, key) ? process.env[key] : undefined ; 
    }

    public configure(path?:Nullable<string>, opts?:Nullable<DefaultsConfigurationOptions>) {
        TSError.assertNotInBrowser('TSDefaults.configure') ;
        if (!$isobject(process) || !$isobject(process!.env)) {
            TSError.throw('TSDefaults.configure(): process.env is not defined', { path:path, options:opts}) ;
        }
        const debug = !!opts?.debug ;
        path = $absolute($strlen(path) > 0 ? path! : '.env') ;
    
        const buffer = $readBuffer(path) ;
        if (!$ok(buffer)) { 
            if (debug) { $logterm(`&R&w TSDefaults.configure(): impossible to read environment file '${path}'  &0`) ; }
        }
        else if (!$ok(_configurationEnv(buffer, { merge:process.env as StringDictionary, ...opts }))) {
            if (debug) { $logterm(`&R&w TSDefaults.configure(): impossible to interpret environment file '${path}'  &0`) ; }
        }
    }

    public static defaults(): TSDefaults {
		if (!this.__instance) {
			this.__instance = new TSDefaults() ;
		}
		return this.__instance ;
	}

}

// interprets the .env file read by TSDefaults.configure() like $env() does (env.ts, which is not imported here)
function _configurationEnv(buffer:Buffer, opts:TSEnvOptions):TSDictionary|null {
    return __parsenv($charset(opts.encoding).stringFromData(buffer), opts, undefined, $logterm) ;
}

export function $tmp():string { return TSDefaults.defaults().tmpDirectory ; }
export function $locales(locale?:Nullable<language|country|TSCountry>):NonNullFields<Locales> { return TSDefaults.defaults().locales(locale) ; }
export function $country(s:Nullable<string>):country | null { return TSDefaults.defaults().country(s) ; }
export function $language(s?:Nullable<TSCountry|string>):language | null { return TSDefaults.defaults().language(s) ; }
export function $continentName(cont:Nullable<continent>, lang?:Nullable<language>): string | null { return TSDefaults.defaults().continentName(cont, lang) ; }
export function $currency(s?:Nullable<TSCountry|string>):currency | null { return TSDefaults.defaults().currency(s) ; }
export function $config(path?:Nullable<string>, opts?:Nullable<DefaultsConfigurationOptions>) { TSDefaults.defaults().configure(path, opts) ; }

// to get default language, tou call $language() with no parameters or TSDefaults.defaults().defaultLanguage 

// function to manage your own global defaults.
// warning: all of this defaults are stored in memory
export function $default(key:string):any { return TSDefaults.defaults().getValue(key) ; }
export function $setdefault(key:string, value:any=undefined) { TSDefaults.defaults().setValue(key, value) ; }
export function $removedefault(key:string) { TSDefaults.defaults().setValue(key, undefined) ; }

export function $unitDefinition(key:string, locale?:Nullable<LocaleInfo>):Nullable<UnitDefinition> {
    const loc = !$ok(locale) || $isstring(locale) || (locale instanceof TSCountry) ? $locales(locale as any) : locale as Locales ;
    const a = loc.unitNames[key] ;
    if (!$ok(a)) { return undefined ; }
    if (!$isarray(a) || !$isstring(a[0]) || !$isstring(a[1])) { return null ; }
    const s = $ftrim(a[0]) ;
    const p = $ftrim(a[1]) ;
    if (!s.length || !p.length) { return null ; }
    return { singular:s, plural:p, unit:$isstring(a[2]) ? $ftrim(a[2]) : ''} ;
}
