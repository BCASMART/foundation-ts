import { Comparison, Nullable, Same, StringDictionary, uint, UINT32_MAX, uint8, UINT8_MAX, UINT8_MIN } from "./types";

// core imports
import { $string } from "./stringcore";
import { $ftrim, $isnumber, $isstring, $isunsigned, $ok, $strlen, $keys, $numcompare } from "./core";
import { $round } from "./numbercore";
import { __hex1, __hex2 } from "./string_tables";
import { TSError } from "./tserrors";

// other foundation imports
import { $equal } from "./compare";
import { TSCache } from "./tscache";
import { TSClone, TSLeafInspect, TSObject } from "./tsobject";
import { $logheader, $logterm } from "./utils";

/**
 * TSColor are immutable objects. The web named colors and the blacks of
 * the 3 color spaces are permanent instances, the other colors may be
 * cached (a bounded cache). It's a one class implementation
 * of three colorspace. It's agains all OOD rules but it's efficient
 * in that case because of the proximity between CMYK and Grayscale
 * and the usage of primitives methods like rgb() or grayComponent() or
 * cmykComponents()
 */
export interface TSColorToStringOptions {
    removeAlpha?:boolean| null ;    
    uppercase?:boolean| null ;      
    shortestCSS?:boolean| null ;    
    rgbaCSSLike?:boolean| null ;    
    colorSpace?:TSColorSpace| null ;
}

/**
 *  Those are the 3 colorspace we can use.
 *  If you need HSL or HSB values for a color,
 *  use the hsb() or hsl() instance methods to
 *  get the values you need. 
 */
export enum TSColorSpace {
    RGB         = 'RGB',
    CMYK        = 'CMYK',
    Grayscale   = 'GRAYSCALE'
}

export enum TSToGrayScaleMode {
    Brightess,
    Luminosity,
    Luminance
}

const customInspectSymbol = Symbol.for('nodejs.util.inspect.custom') ;

export class TSColor implements TSObject, TSLeafInspect, TSClone<TSColor> {
    public readonly colorSpace:TSColorSpace ;
    private readonly _channels:number[] ;
	private readonly _opacity: number;    // [0 .. 1] in all color spaces
    private readonly _name?: string ;
    // TSColor is immutable (private constructor, _channels/_opacity never
    // reassigned after it), so these derived tuples are computed at most once
    // per instance and reused forever after, and returned by reference by rgb()
    // and cmykComponents(). Since the colors are shared (permanent table and
    // FIFO cache), these tuples are shared too: they are typed `readonly`
    // (compile-time only) but NOT frozen, because in V8 freezing costs ~70 ns
    // per tuple and reading a frozen array is several times slower (getters
    // ~x3; measured in 1.8.14). Callers must never modify them (see rgb()).
    private _rgbCache?:readonly [uint8, uint8, uint8] ;
    private _cmykCache?:readonly [number, number, number, number] ;

    // Since 1.8.14, the colors are kept in two tables, both filled at their first use (not when the module
    // is loaded) :
    //   - a permanent table, never evicted : the web named colors (found by their name, and by their key)
    //     and the RGB, CMYK and grayscale blacks, which are thus always the same instances ;
    //   - a private TSCache (fifo, not a named cache: it cannot be reached from outside) for all the other
    //     colors, with one numeric key per color (see _rgbCacheKey() and _cmykCacheKey(): the RGB keys are
    //     negative, the CMYK and grayscale ones are positive or zero, so they never collide). Its memory is
    //     bounded and it keeps caching the new colors once full : a color which is not permanent may be a
    //     new instance after its eviction (compare colors with isEqual()).
    private static __namedColors:Map<string,TSColor>|undefined ;
    private static __permanentColors:Map<number,TSColor>|undefined ;
    private static __colorsCache:TSCache<number,TSColor>|undefined ;
    private static readonly __colorCacheMaxCount = 2048 ;

    // THOSE ARE PRIMARY Grayscale or CMYK COLORS
    // TO GET RGB Colors use TSColor.rgb(). 
    // EG: To get a named color called green, use: TSColor.rgb('green')
    public static black()  { return TSColor.grayscale(0) ; }
    public static white()  { return TSColor.grayscale(1) ; }
	public static cyan()   { return TSColor.cmyk(1,0,0,0) ; }
	public static magenta(){ return TSColor.cmyk(0,1,0,0) ; }
	public static yellow() { return TSColor.cmyk(0,0,1,0) ; }
    public static red()    { return TSColor.cmyk(0,1,1,0) ; }
	public static green()  { return TSColor.cmyk(1,0,1,0) ; }
	public static blue()   { return TSColor.cmyk(1,1,0,0) ; }
	
    public static fromString(rgbStringColor:Nullable<string>):TSColor | null {
        const s = _trimmedColorString(rgbStringColor) ;
        if (!s.length) { return null ; }

        // no web color name starts with '#' : such a string can only be a hex string
        if (_charCode(s, 0) !== 0x23) {
            const named = TSColor._namedColors().get(_lowerCaseColorString(s)) ;
            if (named !== undefined) { return named ; }
            // since 1.8.15, the CSS functional notations rgb(), rgba(), hsl() and hsla() (see _parseCSSColorFunction())
            if (_charCode(s, s.length - 1) === 0x29) { // ')'
                const fpacked = _parseCSSColorFunction(_lowerCaseColorString(s)) ;
                return fpacked < 0 ? null : TSColor._rgbColorFromPacked(fpacked) ;
            }
        }
        // a hex string is parsed (in upper or lower case), then found by its key (the spellings of a color are not keys)
        const packed = _parseHexColor(s) ;
        return packed < 0 ? null : TSColor._rgbColorFromPacked(packed) ;
    }

	public static rgb(stringColor: string):TSColor;
	public static rgb(colorDefinition: number):TSColor;
	public static rgb(R: number, G: number, B: number, A?: number):TSColor;
    public static rgb():TSColor {
        if (arguments.length === 1) { return TSColor._rgbFromValue(arguments[0]) ; }
        if (arguments.length === 3 || arguments.length === 4) {
            return TSColor._rgbFromChannels(arguments[0], arguments[1], arguments[2], arguments.length === 4 ? arguments[3] : 0xFF) ;
        }
        // only throws on arguments wrong count
        TSError.throw('TSColor.rgb() : Bad parameters', { arguments:Array.from(arguments)}) ;
    }

    // a string color or an unsigned color definition (ARGB with an inverted alpha)
    private static _rgbFromValue(value:any):TSColor {
        if ($isstring(value)) {
            const fsc = TSColor.fromString(value) ;
            if ($ok(fsc)) { return fsc ;}
        }
        else if ($isunsigned(value, UINT32_MAX)) {
            // by calling the static methods, the color will be cached.
            return TSColor.rgb((value >> 16) & 0xff, (value >> 8) & 0xff, value & 0xff, 0xff - ((value >> 24) & 0xff)) ;
        }
        return TSColor.rgb(0,0,0) ; // bad single parameter => we return a black color               
    }

    // the rule of the 4 numeric factories (rgb(R,G,B,A), rgbcomponents(), cmyk(), grayscale()):
    // a value which is not a finite number gives the black of the color space (the same shared instance),
    // a finite value out of range is clamped.
    // Since 1.8.14, a finite channel is clamped to [0, 255] and rounded (it used to give black).
    private static _rgbFromChannels(R:any, G:any, B:any, A:any):TSColor {
        if (!_allFinite(R, G, B, A)) {
            return TSColor.rgb(0,0,0) ; // a channel which is not a finite number => we return the RGB black
        }
        return TSColor._rgbColor(_channelByte(R), _channelByte(G), _channelByte(B), _channelByte(A)) ;
    }

    // rgbcomponents(), cmyk() and grayscale() follow the rule of rgb(R,G,B,A) : a parameter which is not
    // a finite number gives the black of the color space (the same shared instance), the finite values are
    // clamped to [0, 1] and an absent (null or undefined) opacity means 1.
    // Before 1.8.14, they did throw a 'Bad parameters' TSError for a parameter which was not a finite number.
    public static rgbcomponents(r:number, g:number, b:number, opacity?:number):TSColor {
        opacity = _defaultOpacity(opacity) ;
        if (!_allFinite(r, g, b, opacity)) { return TSColor.rgb(0,0,0) ; } // the RGB black
        return TSColor.rgb(_toByte(_component(r)), _toByte(_component(g)), _toByte(_component(b)), _toByte(_component(opacity))) ;
    }

    // Since 1.8.15, an RGB color from its HSL definition, in the units of the hsl() instance method: h in degrees
    // (any finite value, taken modulo 360), s and l in [0, 100]. alpha is a byte in [0, 255] like the A of
    // rgb(R, G, B, A) (absent, null or undefined: 255, opaque). It follows the rule of rgb(R, G, B, A) : a parameter
    // which is not a finite number gives the RGB black, the finite values out of range are clamped. The channels are
    // computed with the CSS Color 4 algorithm and rounded to the nearest byte.
    public static hsl(h:number, s:number, l:number, alpha?:Nullable<number>):TSColor {
        const A = $ok(alpha) ? alpha! : 0xFF ;
        if (!_allFinite(h, s, l, A)) { return TSColor.rgb(0,0,0) ; } // the RGB black
        return TSColor._rgbColorFromPacked(_hslToPacked(h, s / 100, l / 100, _channelByte(A))) ;
    }
    
    public static cmyk(C:number,M:number,Y:number,K:number, opacity?:number):TSColor {
        opacity = _defaultOpacity(opacity) ;
        if (!_allFinite(C, M, Y, K, opacity)) { return TSColor.cmyk(0,0,0,1) ; } // the CMYK black
        return TSColor._cmykColor(TSColorSpace.CMYK, [_component(C), _component(M), _component(Y), _component(K)], _component(opacity)) ;
    }

    public static grayscale(whiteIntensity:number, opacity?:number):TSColor {
        opacity = _defaultOpacity(opacity) ;
        if (!_allFinite(whiteIntensity, opacity)) { return TSColor.grayscale(0) ; } // the grayscale black
        return TSColor._cmykColor(TSColorSpace.Grayscale, [0, 0, 0, 1 - _component(whiteIntensity)], _component(opacity)) ;
    }

    // logs the permanent colors (the web named colors, then the blacks), then the cached colors
    public static logColorCache() {
        $logheader('TSColor permanent colors:') ;
        for (const [name, color] of TSColor._namedColors()) { $logterm(`${name}: ${color.toString()}`) ; }
        for (const color of TSColor._permanentColors().values()) {
            if (!color.name.length) { $logterm(`${color.colorSpace} black: ${color.toString()}`) ; }
        }
        const cache = TSColor._colorsCache() ;
        $logheader(`TSColor cache (${cache.size} / ${TSColor.__colorCacheMaxCount} colors):`) ;
        for (const color of cache.values()) { $logterm(`${color.colorSpace}: ${color.toString()}`) ; }
    }

    /*
        TSColor constructor is private.
        Use rgb() grayscale() and cmyk() static methods
        to create new colors.
    */
    private constructor(colorSpace:TSColorSpace, channels:number[], opacity:number, name?:string) {
        this.colorSpace = colorSpace ;
        this._channels = channels ;
        this._opacity = opacity ;
        if ($strlen(name)) { this._name = name! }
    } 

    // ================== primitive methods =======================
    /**
     * Returns the RGB bytes of the color.
     * For a CMYK or grayscale color, the returned array is the internal cache of
     * the instance, shared by every user of this (cached, shared) color: it must
     * never be modified (its type is readonly and, for performance reasons, it is
     * not frozen). Copy it (`[...c.rgb()]`) if you need a mutable array.
     */
    public rgb():readonly [uint8, uint8, uint8]  {
        if (this.colorSpace === TSColorSpace.RGB) {
            // native representation : nothing expensive to avoid recomputing,
            // so no cache involved at all here.
            return [(this._channels[0] & 0xFF) as uint8, (this._channels[1] & 0xFF) as uint8, (this._channels[2] & 0xFF) as uint8] ;
        }
        if ($ok(this._rgbCache)) { return this._rgbCache! ; }
        const [r,g,b] = this.rgbComponents() ;
        const ret:[uint8, uint8, uint8] = [_toByte(r), _toByte(g), _toByte(b)] ;
        this._rgbCache = ret ;
        return ret ;
    }

    public rgbComponents():[number, number, number]  {
        if (this.colorSpace === TSColorSpace.RGB) {
            const [R,G,B] = this.rgb() ; 
            return [_toUnit(R), _toUnit(G), _toUnit(B)] ;
        }
        const [C,M,Y,K] = this.cmykComponents() ;
        return [(1-K)*(1-C), (1-K)*(1-M), (1-K)*(1-Y)] ;
    }

    /**
     * Returns the CMYK components (in [0 .. 1]) of the color.
     * For an RGB color, the returned array is the internal cache of the instance,
     * shared by every user of this (cached, shared) color: it must never be
     * modified (its type is readonly and, for performance reasons, it is not
     * frozen). Copy it (`[...c.cmykComponents()]`) if you need a mutable array.
     */
    public cmykComponents():readonly [number, number, number, number] {
        if (this.colorSpace !== TSColorSpace.RGB) {
            // native representation (CMYK or Grayscale, the latter stored as
            // CMYK with C=M=Y=0) : nothing expensive to avoid recomputing.
            return [this._channels[0], this._channels[1], this._channels[2], this._channels[3]] ;
        }
        if ($ok(this._cmykCache)) { return this._cmykCache! ; }
        const [r,g,b] = this.rgbComponents() ;
        let C = 1 - r ;
        let M = 1 - g ;
        let Y = 1 - b ;
        let K = 1 ;
        if ( C < K ) { K = C ; }
        if ( M < K ) { K = M ; }
        if ( Y < K ) { K = Y ; }
        const ret:[number, number, number, number] = K >= 1 ? [0, 0 ,0 ,1] : [(C - K) / (1 - K), (M - K) / (1 - K), (Y - K) / (1 - K), K] ;
        this._cmykCache = ret ;
        return ret ;
    }

    // the brightness (the B of HSB) without its rounding to a percentage
    public grayComponent(): number {
        if (this.colorSpace !== TSColorSpace.RGB) {
            const [C,M,Y,K] = this.cmykComponents() ; 
            if (K >= 1) { return 0 ; }
            if (C === 0 && M === 0 && Y === 0) { return 1-K ; }
        }
        return Math.max(...this.rgbComponents()) ;
    }

    // ================== accessors ===============================
    public get name():string { return $string(this._name) ; }
	public clone():this { return this ; } // no clone on immutable objects

    // RGB color space : direct channel read when already in RGB space (no
    // tuple involved at all) ; falls back to the now-memoized rgb() otherwise.
    public get red():uint8   { return (this.colorSpace === TSColorSpace.RGB ? this._channels[0] & 0xFF : this.rgb()[0]) as uint8 ;}
    public get green():uint8 { return (this.colorSpace === TSColorSpace.RGB ? this._channels[1] & 0xFF : this.rgb()[1]) as uint8 ;}
    public get blue():uint8  { return (this.colorSpace === TSColorSpace.RGB ? this._channels[2] & 0xFF : this.rgb()[2]) as uint8 ;}
    public get alpha():uint8 { return _toByte(this._opacity) ;}
    public get transparency():uint8 { return 255 - this.alpha as uint8 ; }

    // CYMK color space : same direct-read idea, mirroring the branch already
    // used inside cmykComponents() itself (Grayscale is stored as CMYK with
    // C=M=Y=0, so this also covers Grayscale colors).
    public get cyan():number    { return this.colorSpace !== TSColorSpace.RGB ? this._channels[0] : this.cmykComponents()[0] ; }
    public get magenta():number { return this.colorSpace !== TSColorSpace.RGB ? this._channels[1] : this.cmykComponents()[1] ; }
    public get yellow():number  { return this.colorSpace !== TSColorSpace.RGB ? this._channels[2] : this.cmykComponents()[2] ; }
    public get black():number   { return this.colorSpace !== TSColorSpace.RGB ? this._channels[3] : this.cmykComponents()[3] ; }
    public get opacity():number { return this._opacity ; }

    // GRAY color space
    public get gray():number    { return this.grayComponent() ; }

    // other accessors
    public get luminosity():number {
        // formula from https://www.johndcook.com/blog/2009/08/24/algorithms-convert-color-grayscale/
        const [r,g,b] = this.rgbComponents() ;
		return 0.21 * r + 0.72 * g + 0.07 * b ;
    }

    public get luminance(): number {
        const [r,g,b] = this.rgbComponents() ;
		return 0.3 * r + 0.59 * g + 0.11 * b ;
    }

    public get isPale(): boolean { return this.luminance > 0.6; }

    // ================== other methods ===========================

    public hsl():[number, number, number] {
        const [r,g,b] = this.rgbComponents() ;
        const l = Math.max(r, g, b);
        const s = l - Math.min(r, g, b);
        const h = _hue(r, g, b, l, s) ;
        let saturation = 0 ;
        if (s) { saturation = (2 * l - s) <= 1 ? s / (2 * l - s) : s / (2 - (2 * l - s)) ; } // 2*l-s = max+min = 2 * lightness
        return [
            $round(60 * (h < 0 ? h + 6 : h)),
            $round(100 * saturation),
            $round((100 * (2 * l - s)) / 2),
        ];
    }

    public hsb():[number, number, number] { 
        const [r,g,b] = this.rgbComponents() ;
        if (r === g && g === b) {
            return [0, 0, $round(r*100)]
        }
        const v = Math.max(r, g, b) ;
        const n = v - Math.min(r, g, b) ;
        const h = _hue(r, g, b, v, n) ;
        return [
            $round(60 * (h < 0 ? h + 6 : h)), 
            $round(v && (n / v) * 100), 
            $round(v * 100)
        ] ;     
    }

    public toAlpha(newAlpha:uint8):TSColor {
        if (!$isunsigned(newAlpha, 0xFF)) {
            TSError.throw(`TSColor.toAlpha() : Bad alpha parameter ${newAlpha}`, { newAlpha:newAlpha }) ;
        }
        if (this.colorSpace !== TSColorSpace.RGB) { return this.toOpacity(newAlpha / 255.0) ; }
        if (newAlpha === this.alpha) { return this ; } 
        const [R,G,B] = this.rgb() ;
        return TSColor.rgb(R,G,B, newAlpha) ;
    }

    public toOpacity(newOpacity:number):TSColor {
        newOpacity = _component(newOpacity) ;
        if (this.colorSpace === TSColorSpace.RGB) { return this.toAlpha(_toByte(newOpacity)) ; }
        if (newOpacity === this._opacity) { return this ; } 
        const [C,M,Y,K] = this.cmykComponents() ; 
        return this.colorSpace === TSColorSpace.Grayscale ? TSColor.grayscale(1-K, newOpacity) : TSColor.cmyk(C,M,Y,K, newOpacity) ;
    }

    public toRGB():TSColor       { 
        if (this.colorSpace === TSColorSpace.RGB) { return this ; }
        const [R,G,B] = this.rgb() ;
        return TSColor.rgb(R,G,B, this.alpha) ; 
    }

    public toCMYK():TSColor      {
        if (this.colorSpace === TSColorSpace.CMYK) { return this ; }
        const [C,M,Y,K] = this.cmykComponents() ;
        return TSColor.cmyk(C,M,Y,K,this.opacity) ;
    }

    // usesLuminosity = true if you want another more precise RGB or CMYK to grayscale conversion 
    public toGrayscale(mode:TSToGrayScaleMode=TSToGrayScaleMode.Brightess):TSColor {
        if (this.colorSpace === TSColorSpace.Grayscale) { return this ; }
        let gray:number ;
        if (mode === TSToGrayScaleMode.Brightess) { gray = this.grayComponent() ; }
        else if (mode === TSToGrayScaleMode.Luminosity) { gray = this.luminosity ; }
        else { gray = this.luminance ; }
        return TSColor.grayscale(gray, this._opacity) ;
    }

    public lighterColor(): TSColor { return this._modifiedColorsColor(1, _cmykLighter, _rgbLighter) ; }
    public darkerColor(): TSColor { return this._modifiedColorsColor(1, _cmykDarker, _rgbDarker) ; }

    public lightestColor(): TSColor { return this._modifiedColorsColor(2, _cmykLighter, _rgbLighter) ; }
    public darkestColor(): TSColor { return this._modifiedColorsColor(2, _cmykDarker, _rgbDarker) ; }

	public matchingColor(): TSColor { return this.isPale ? this.darkestColor() : this.lightestColor(); }

	public valueOf(): number {
        const [R,G,B] = this.rgb() ;
		return (((0xff - this.alpha) << 24) | (R << 16) | (G << 8) | B) >>> 0 ; // unsigned since 1.8.14 (it was negative for alpha <= 127)
	}
	public toUnsigned(): uint { return <uint>this.valueOf(); }
    public toNumber():number { return this.valueOf() ; }

    public [Symbol.toPrimitive](hint: "number" | "string" | "default") {
        const [R,G,B] = this.rgb() ;
        if (hint === "string") { return _colorToStandardCSS(R, G, B, this.alpha) ; }
        return (((0xff - this.alpha) << 24) | (R << 16) | (G << 8) | B) >>> 0 ;
    }

    // similar colors have the same RGB bytes and the same alpha, whatever their color spaces are
    // (isEqual() is the exact equality)
    public isSimilar(other:TSColor):boolean {
        if (this === other) { return true ; }
        if (!(other instanceof TSColor) || this.alpha !== other.alpha) { return false ; }
        const [R1, G1, B1] = this.rgb() ;
        const [R2, G2, B2] = other.rgb() ;
        return R1 === R2 && G1 === G2 && B1 === B2 ;    
    }
    // ============ TSLeafInspect conformance =============== 
    public leafInspect(): string {
        switch (this.colorSpace) {
            case TSColorSpace.RGB:{
                const [R,G,B] = this.rgb() ;
                return `<RGB ${R} ${G} ${B}/${this.alpha}>` ;
            }
            case TSColorSpace.CMYK:{
                const [C,M,Y,K] = this.cmykComponents() ;
                return `<CMYK ${C} ${M} ${Y} ${K}/${this.opacity}>` ;
            }
            case TSColorSpace.Grayscale:{
                const [,,,KS] = this.cmykComponents() ;
                return `<GRAY ${1-KS}/${this.opacity}>` ;
            }
        }
    }

    // @ts-ignore
    [customInspectSymbol](depth:number, inspectOptions:any, inspect:any) {
        return this.leafInspect()
    }

	// ============ TSObject conformance =============== 
	public isEqual(other: any): boolean {
        return this === other || (
            other instanceof TSColor && 
            this.colorSpace === other.colorSpace && 
            this._opacity === other._opacity &&
            $equal(this._channels, other._channels)
        )
	}

    public compare(other:any): Comparison {
        if (this === other) { return Same ; }
        return other instanceof TSColor ? $numcompare(this.luminance, other.luminance) : undefined ;
    }

	public toString(opts?: Nullable<TSColorToStringOptions>): string {
        if (!$ok(opts)) { opts = {}; }
        const colorSpace = $ok(opts.colorSpace) ? opts.colorSpace! : this.colorSpace ;
        let opacity ;

        if (colorSpace === TSColorSpace.RGB) {
            return this._toStringRGB(opts) ;
        }
        opacity = this.opacity ;
        const [C,M,Y,K] = this.cmykComponents() ;
        if (colorSpace === TSColorSpace.Grayscale) {
            return opacity === 1 || !!opts.removeAlpha ? `gray(${1-K})` : `gray(${1-K}, ${opacity})`
        }
        return opacity === 1 || !!opts.removeAlpha ? `cmyk(${C},${M},${Y},${K})` : `cmyka(${C},${M},${Y},${K},${opacity})`
    }
    
	public toJSON(): any {
        switch (this.colorSpace) {
            case TSColorSpace.CMYK:{
                const [C,M,Y,K] = this.cmykComponents() ;
                return {cyan: C, magenta: M, yellow: Y, black:K, opacity:this._opacity} ;
            }
            case TSColorSpace.Grayscale:{
                const [,,,KS] = this.cmykComponents() ;
                return {grayscale: 1-KS, opacity:this._opacity} ;
            }
            case TSColorSpace.RGB:{
                const [R,G,B] = this.rgb() ;
                return this.alpha === 255 ? _colorToStandardCSS(R,G,B) : { red:R, green:G, blue:B, alpha:this.alpha } ;
            }
         }        
	}

	public toArray(): number[] { return [...this._channels, this.colorSpace === TSColorSpace.RGB ? this.alpha : this._opacity]; }

    // =============== private methods =========================

    private _toStringRGB(opts: TSColorToStringOptions): string {
        const [R,G,B] = this.rgb() ;
        const alpha = this.alpha ;

        if ((this.alpha === 255 && !opts.rgbaCSSLike)  || !!opts.removeAlpha) {
            if (!!opts.shortestCSS && _isShortRGB(R,G,B)) {
                return _colorToShortCSS(R, G, B, opts.uppercase) ;
            }
            return _colorToStandardCSS(R, G, B, undefined, opts.uppercase) ;
        }
        if (opts.rgbaCSSLike) {
            return _colorToStandardCSS(R, G, B, alpha, opts.uppercase)
        }
        return `rgba(${R},${G},${B},${this.opacity})` ;    
    }

    private _modifiedColorsColor(times:number, cmykFunction:(x:number)=>number, rgbFunction:(x:number)=>uint8): TSColor {
        if (this.colorSpace === TSColorSpace.RGB) {
            let [R,G,B] = this.rgb() ;
            for (let i = 0 ; i < times ;i++) { 
                R = rgbFunction(R) ; G = rgbFunction(G) ; B = rgbFunction(B) ;
            }
            return TSColor.rgb(R, G, B, this.alpha) ;
        }
        let [C,M,Y,K] = this.cmykComponents() ;
        for (let i = 0 ; i < times ;i++) { 
            C = cmykFunction(C) ; M = cmykFunction(M) ;
            Y = cmykFunction(Y) ; K = cmykFunction(K) ;
        }
        return this.colorSpace === TSColorSpace.Grayscale ? 
            TSColor.grayscale(1-K, this._opacity) :
            TSColor.cmyk(C, M, Y, K, this._opacity) ;
	}




















































    private static readonly __TSWebColorNames: StringDictionary = {
        aliceblue: "#f0f8ff",
        antiquewhite: "#faebd7",
        aqua: "#00ffff",
        aquamarine: "#7fffd4",
        azure: "#f0ffff",
        beige: "#f5f5dc",
        bisque: "#ffe4c4",
        black: "#000000",
        blanchedalmond: "#ffebcd",
        blue: "#0000ff",
        blueviolet: "#8a2be2",
        brown: "#a52a2a",
        burlywood: "#deb887",
        cadetblue: "#5f9ea0",
        chartreuse: "#7fff00",
        chocolate: "#d2691e",
        coral: "#ff7f50",
        cornflowerblue: "#6495ed",
        cornsilk: "#fff8dc",
        crimson: "#dc143c",
        cyan: "#00ffff",
        darkblue: "#00008b",
        darkcyan: "#008b8b",
        darkgoldenrod: "#b8860b",
        darkgray: "#a9a9a9",
        darkgreen: "#006400",
        darkgrey: "#a9a9a9",
        darkkhaki: "#bdb76b",
        darkmagenta: "#8b008b",
        darkolivegreen: "#556b2f",
        darkorange: "#ff8c00",
        darkorchid: "#9932cc",
        darkred: "#8b0000",
        darksalmon: "#e9967a",
        darkseagreen: "#8fbc8f",
        darkslateblue: "#483d8b",
        darkslategray: "#2f4f4f",
        darkturquoise: "#00ced1",
        darkviolet: "#9400d3",
        deeppink: "#ff1493",
        deepskyblue: "#00bfff",
        dimgray: "#696969",
        dimgrey: "#696969",
        dodgerblue: "#1e90ff",
        firebrick: "#b22222",
        floralwhite: "#fffaf0",
        forestgreen: "#228b22",
        fuchsia: "#ff00ff",
        gainsboro: "#dcdcdc",
        ghostwhite: "#f8f8ff",
        goldenrod: "#daa520",
        gold: "#ffd700",
        gray: "#808080",
        green: "#00ff00",
        greenyellow: "#adff2f",
        grey: "#808080",
        honeydew: "#f0fff0",
        hotpink: "#ff69b4",
        indianred: "#cd5c5c",
        indigo: "#4b0082",
        ivory: "#fffff0",
        khaki: "#f0e68c",
        lavenderblush: "#fff0f5",
        lavender: "#e6e6fa",
        lawngreen: "#7cfc00",
        lemonchiffon: "#fffacd",
        lightblue: "#add8e6",
        lightcoral: "#f08080",
        lightcyan: "#e0ffff",
        lightgoldenrodyellow: "#fafad2",
        lightgray: "#d3d3d3",
        lightgreen: "#90ee90",
        lightgrey: "#d3d3d3",
        lightpink: "#ffb6c1",
        lightsalmon: "#ffa07a",
        lightseagreen: "#20b2aa",
        lightskyblue: "#87cefa",
        lightslategray: "#778899",
        lightslategrey: "#778899",
        lightsteelblue: "#b0c4de",
        lightyellow: "#ffffe0",
        lime: "#00ff00",
        limegreen: "#32cd32",
        linen: "#faf0e6",
        magenta: "#ff00ff",
        maroon: "#800000",
        mediumaquamarine: "#66cdaa",
        mediumblue: "#0000cd",
        mediumorchid: "#ba55d3",
        mediumpurple: "#9370db",
        mediumseagreen: "#3cb371",
        mediumslateblue: "#7b68ee",
        mediumspringgreen: "#00fa9a",
        mediumturquoise: "#48d1cc",
        mediumvioletred: "#c71585",
        midnightblue: "#191970",
        mintcream: "#f5fffa",
        mistyrose: "#ffe4e1",
        moccasin: "#ffe4b5",
        navajowhite: "#ffdead",
        navy: "#000080",
        oldlace: "#fdf5e6",
        olive: "#808000",
        olivedrab: "#6b8e23",
        orange: "#ffa500",
        orangered: "#ff4500",
        orchid: "#da70d6",
        palegoldenrod: "#eee8aa",
        palegreen: "#98fb98",
        paleturquoise: "#afeeee",
        palevioletred: "#db7093",
        papayawhip: "#ffefd5",
        peachpuff: "#ffdab9",
        peru: "#cd853f",
        pink: "#ffc0cb",
        plum: "#dda0dd",
        powderblue: "#b0e0e6",
        purple: "#800080",
        rebeccapurple: "#663399",
        red: "#ff0000",
        rosybrown: "#bc8f8f",
        royalblue: "#4169e1",
        saddlebrown: "#8b4513",
        salmon: "#fa8072",
        sandybrown: "#f4a460",
        seagreen: "#2e8b57",
        seashell: "#fff5ee",
        sienna: "#a0522d",
        silver: "#c0c0c0",
        skyblue: "#87ceeb",
        slateblue: "#6a5acd",
        slategray: "#708090",
        slategrey: "#708090",
        snow: "#fffafa",
        springgreen: "#00ff7f",
        steelblue: "#4682b4",
        tan: "#d2b48c",
        teal: "#008080",
        thistle: "#d8bfd8",
        tomato: "#ff6347",
        turquoise: "#40e0d0",
        violet: "#ee82ee",
        wheat: "#f5deb3",
        white: "#ffffff",
        whitesmoke: "#f5f5f5",
        yellow: "#ffff00",
        yellowgreen: "#9acd32",
    };

    // the RGB color of these bytes : a permanent color, a cached one, or a new one (then cached)
    private static _rgbColor(R:uint8, G:uint8, B:uint8, A:uint8):TSColor {
        return TSColor._rgbColorFromPacked(_packRGBA(R, G, B, A)) ;
    }

    // the same, from the 4 bytes packed in one number (see _packRGBA())
    private static _rgbColorFromPacked(packed:number):TSColor {
        const key = _rgbCacheKey(packed) ;
        const permanent = TSColor._permanentColors().get(key) ;
        if (permanent !== undefined) { return permanent ; }
        const cache = TSColor._colorsCache() ;
        let color = cache.get(key) ;
        if (color === undefined) {
            color = new TSColor(TSColorSpace.RGB, [_byteOf(packed, 3), _byteOf(packed, 2), _byteOf(packed, 1)], _toUnit(_byteOf(packed, 0))) ;
            cache.set(key, color) ;
        }
        return color ;
    }

    // colorSpace is folded into the low bit of the key (rather than kept
    // implicit) on purpose : a Grayscale color and a CMYK color can share the
    // exact same underlying channel numbers (Grayscale is stored as CMYK with
    // C=M=Y=0) while still being observably different objects (colorSpace
    // affects compare()/isEqual()'s fast path and toString()'s output format)
    // — see _cmykCacheKey().
    // the cache key is quantized: a cached color is only returned if its components are the asked ones,
    // computation jitters apart (eg. 1-0.7 and 0.3), so the cache never changes the asked color
    private static _cmykColor(colorSpace:TSColorSpace, channels:number[], opacity:number):TSColor {
        const [C,M,Y,K] = channels ;
        const key = _cmykCacheKey(colorSpace, C, M, Y, K, opacity) ;
        const cache = TSColor._colorsCache() ;
        // the only permanent CMYK and grayscale colors are the blacks
        const cached = key === __cmykBlackKey || key === __grayBlackKey ? TSColor._permanentColors().get(key) : cache.get(key) ;
        if (cached !== undefined && _sameComponents([...cached._channels, cached._opacity], [...channels, opacity])) { return cached ; }
        const color = new TSColor(colorSpace, channels, opacity) ;
        if (cached === undefined) { cache.set(key, color) ; } // a quantized key already used is not replaced
        return color ;
    }

    // the cache of the colors which are not permanent, created at its first use
    private static _colorsCache():TSCache<number,TSColor> {
        let cache = TSColor.__colorsCache ;
        if (cache === undefined) {
            cache = new TSCache<number,TSColor>({ policy:'fifo', maxCount:TSColor.__colorCacheMaxCount }) ;
            TSColor.__colorsCache = cache ;
        }
        return cache ;
    }

    // the permanent colors by key (filled at the first use)
    private static _permanentColors():Map<number,TSColor> {
        if (TSColor.__permanentColors === undefined) { TSColor._fillPermanentColors() ; }
        return TSColor.__permanentColors! ;
    }

    // the web named colors by name (lower case)
    private static _namedColors():Map<string,TSColor> {
        if (TSColor.__namedColors === undefined) { TSColor._fillPermanentColors() ; }
        return TSColor.__namedColors! ;
    }

    private static _fillPermanentColors():void {
        const names = new Map<string,TSColor>() ;
        const colors = new Map<number,TSColor>() ;
        for (const name of $keys(TSColor.__TSWebColorNames)) {
            const packed = _parseHexColor(TSColor.__TSWebColorNames[name]) ;
            if (packed >= 0) {
                const c = new TSColor(TSColorSpace.RGB, [_byteOf(packed, 3), _byteOf(packed, 2), _byteOf(packed, 1)], _toUnit(_byteOf(packed, 0)), name as string) ;
                names.set(name as string, c) ;
                // for two names of the same color (eg. aqua and cyan), the key gives the last one, as before 1.8.14
                colors.set(_rgbCacheKey(packed), c) ;
            }
        }
        // the RGB black is the 'black' web color
        colors.set(__cmykBlackKey, new TSColor(TSColorSpace.CMYK, [0, 0, 0, 1], 1)) ;
        colors.set(__grayBlackKey, new TSColor(TSColorSpace.Grayscale, [0, 0, 0, 1], 1)) ;
        TSColor.__namedColors = names ;
        TSColor.__permanentColors = colors ;
    }
}


// canonical cache key for CMYK/Grayscale colors : components are floats in
// [0,1], so unlike RGB's uint8 channels there is no natural exact-match key
// for "the same visual color" arrived at through different computations.
// Packs all 5 components (C,M,Y,K,opacity) into a single safe integer instead
// of building a string : Number.prototype.toFixed() benchmarked at ~350x the
// cost of Math.round() here, which ate the entire point of caching. 10-bit
// quantization per component (1024 levels, ~0.001 precision) keeps 5 x 10 = 50
// bits, safely under Number.MAX_SAFE_INTEGER's 53 — and is still far finer
// than the RGB conversion's own 8-bit/255-level ceiling, so nothing
// meaningfully distinguishable is merged. colorSpace is folded into the low
// bit (only CMYK/Grayscale ever reach this function) so a Grayscale and a
// CMYK color with identical channel numbers never collide (they are the same
// channels but a different observable identity — colorSpace affects
// compare()/isEqual()'s fast path and toString()'s output format).
function _cmykCacheKey(colorSpace:TSColorSpace, C:number, M:number, Y:number, K:number, opacity:number):number {
    let v = Math.round(C * 1023) ;
    v = v * 1024 + Math.round(M * 1023) ;
    v = v * 1024 + Math.round(Y * 1023) ;
    v = v * 1024 + Math.round(K * 1023) ;
    v = v * 1024 + Math.round(opacity * 1023) ;
    return v * 2 + (colorSpace === TSColorSpace.Grayscale ? 1 : 0) ;
}

// the keys of the permanent CMYK and grayscale blacks
const __cmykBlackKey = _cmykCacheKey(TSColorSpace.CMYK, 0, 0, 0, 1, 1) ;
const __grayBlackKey = _cmykCacheKey(TSColorSpace.Grayscale, 0, 0, 0, 1, 1) ;

// the 4 bytes R, G, B, A packed in a safe integer (0 to 2^32-1)
function _packRGBA(R:uint8, G:uint8, B:uint8, A:uint8):number {
    return R * 0x1000000 + (G << 16) + (B << 8) + A ;
}

// the byte n (3: R, 2: G, 1: B, 0: A) of packed 4 bytes
function _byteOf(packed:number, n:number):uint8 { return ((packed >>> (n * 8)) & 0xff) as uint8 ; }

// cache key for RGB colors : the 4 packed bytes R, G, B, A (see _packRGBA()) as a negative safe integer
// (-1 to -2^32), so that it never collides with the CMYK and grayscale keys, which are positive or zero
function _rgbCacheKey(packed:number):number { return -1 - packed ; }

// String.prototype.charCodeAt called directly : the methods foundation-ts adds to String.prototype put it in
// a slower (dictionary) mode, which makes each s.charCodeAt() lookup cost more than the parsing itself
const __charCodeAt = String.prototype.charCodeAt ;
function _charCode(s:string, i:number):number { return __charCodeAt.call(s, i) ; }

// Since 1.8.14, the hex strings are parsed on their char codes (no regular expression, no parseInt(), no
// substrings). The accepted forms are the same as before : 'rgb', '#rgb', '#rgba', 'rrggbb', '#rrggbb',
// 'rrggbbaa' and '#rrggbbaa' (but not 'rgba'), in upper or lower case. Returns the packed bytes (see
// _packRGBA(), the alpha is 0xff when absent) or -1 for a string which is not a hex color.
function _parseHexColor(s:string):number {
    const start = _charCode(s, 0) === 0x23 ? 1 : 0 ; // '#'
    const digits = s.length - start ;
    if (digits === 3 || (digits === 4 && start === 1)) { return _parseShortHex(s, start, digits) ; }
    if (digits === 6 || digits === 8) { return _parseLongHex(s, start, digits) ; }
    return -1 ;
}

// 'rgb' or 'rgba' : each digit is doubled
function _parseShortHex(s:string, start:number, digits:number):number {
    let packed = 0 ;
    for (let i = 0 ; i < digits ; i++) {
        const d = _hexDigit(_charCode(s, start + i)) ;
        if (d < 0) { return -1 ; }
        packed = packed * 256 + d * 17 ;
    }
    return digits === 3 ? packed * 256 + 0xff : packed ;
}

// 'rrggbb' or 'rrggbbaa'
function _parseLongHex(s:string, start:number, digits:number):number {
    let packed = 0 ;
    for (let i = 0 ; i < digits ; i += 2) {
        const h = _hexDigit(_charCode(s, start + i)) ;
        const l = _hexDigit(_charCode(s, start + i + 1)) ;
        if (h < 0 || l < 0) { return -1 ; }
        packed = packed * 256 + h * 16 + l ;
    }
    return digits === 6 ? packed * 256 + 0xff : packed ;
}

// the value of a hex digit char code ('0'-'9', 'a'-'f', 'A'-'F'), or -1
function _hexDigit(c:number):number {
    if (c >= 0x30 && c <= 0x39) { return c - 0x30 ; }
    const lc = c | 0x20 ; // 'A'-'F' to 'a'-'f' (only them, and 'a'-'f' themselves, give 'a'-'f')
    return lc >= 0x61 && lc <= 0x66 ? lc - 0x57 : -1 ;
}

// the color string, trimmed like $ftrim() does, without calling it for the usual strings which begin and
// end with a printable ASCII char (no white space is one of them)
function _trimmedColorString(s:Nullable<string>):string {
    if (typeof s !== 'string' || !s.length) { return '' ; }
    return _isPrintableASCII(_charCode(s, 0)) && _isPrintableASCII(_charCode(s, s.length - 1)) ? s : $ftrim(s) ;
}

function _isPrintableASCII(c:number):boolean { return c > 0x20 && c < 0x7f ; }

// the color string in lower case, without calling toLowerCase() for an ASCII string without upper case char
function _lowerCaseColorString(s:string):string {
    for (let i = 0 ; i < s.length ; i++) {
        const c = _charCode(s, i) ;
        if (c > 0x7f || (c >= 0x41 && c <= 0x5a)) { return s.toLowerCase() ; }
    }
    return s ;
}

// Since 1.8.15, the CSS Color 4 functional notations rgb(), rgba(), hsl() and hsla() (rgba and hsla are aliases
// of rgb and hsl, the alpha is optional in all of them), in the legacy syntax (comma separated values, the 3 RGB
// channels of the same kind) or the modern one (space separated values, numbers and percentages may be mixed,
// optional '/ alpha'). RGB channels : numbers (0 to 255) or percentages, alpha : number (0 to 1) or percentage,
// hue : number (degrees) or angle (deg, rad, grad, turn), saturation and lightness : percentages (or numbers
// meaning percentages in the modern syntax only). Out of range values are clamped, the channels rounded.
// The none keyword, calc() and the other color functions are not read. s is in lower case and ends with ')'.
// Returns the packed bytes (see _packRGBA()) or -1 for a string which is not one of these notations.
function _parseCSSColorFunction(s:string):number {
    const open = s.indexOf('(') ;
    const name = s.slice(0, Math.max(open, 0)) ;
    const isRGB = name === 'rgb' || name === 'rgba' ;
    if (!isRGB && name !== 'hsl' && name !== 'hsla') { return -1 ; }
    const tokens = _cssTokens(s.slice(open + 1, -1)) ;
    const legacy = tokens[1] === ',' ;
    const args = legacy ? _cssLegacyArguments(tokens) : _cssModernArguments(tokens) ;
    if (!args) { return -1 ; }
    const values = args.map(_cssValue) ;
    if (values.includes(null)) { return -1 ; }
    const alpha = _cssAlpha(values[3]) ;
    if (alpha < 0) { return -1 ; }
    return isRGB ? _cssRGBPacked(values as _CSSValue[], legacy, alpha as uint8) : _cssHSLPacked(values as _CSSValue[], legacy, alpha as uint8) ;
}

// a CSS number and its unit ('' for none)
type _CSSValue = [number, string] ;

// the arguments of a CSS function, split on the white spaces, ',' and '/' (which are kept as tokens)
function _cssTokens(s:string):string[] {
    const tokens:string[] = [] ;
    let start = -1 ;
    for (let i = 0 ; i <= s.length ; i++) {
        const c = i < s.length ? _charCode(s, i) : 0x20 ;
        const isSeparator = c === 0x2c || c === 0x2f ; // ',' or '/'
        if (isSeparator || _isCSSWhiteSpace(c)) {
            if (start >= 0) { tokens.push(s.slice(start, i)) ; start = -1 ; }
            if (isSeparator) { tokens.push(s.charAt(i)) ; }
        }
        else if (start < 0) { start = i ; }
    }
    return tokens ;
}

function _isCSSWhiteSpace(c:number):boolean { return c === 0x20 || c === 0x09 || c === 0x0a || c === 0x0c || c === 0x0d ; }

// 'a, b, c' or 'a, b, c, alpha' : the 3 or 4 values, or null
function _cssLegacyArguments(tokens:string[]):Nullable<string[]> {
    if (tokens.length !== 5 && tokens.length !== 7) { return null ; }
    const values:string[] = [] ;
    for (let i = 0 ; i < tokens.length ; i += 2) {
        if (i > 0 && tokens[i - 1] !== ',') { return null ; }
        values.push(tokens[i]) ;
    }
    return values ;
}

// 'a b c' or 'a b c / alpha' : the 3 or 4 values, or null
function _cssModernArguments(tokens:string[]):Nullable<string[]> {
    if (tokens.length === 3) { return tokens ; }
    return tokens.length === 5 && tokens[3] === '/' ? [tokens[0], tokens[1], tokens[2], tokens[4]] : null ;
}

// 'grad' is before 'rad' since it ends with it
const __cssUnits = ['%', 'deg', 'grad', 'rad', 'turn'] ;
// a CSS number : no super-linear backtracking (the alternatives and the optional parts begin with distinct chars)
const __cssNumberRegex = /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?$/ ;
const __cssHueFactors:Record<string, number> = { '':1, deg:1, grad:0.9, rad:180 / Math.PI, turn:360 } ;

function _cssValue(token:string):Nullable<_CSSValue> {
    const unit = __cssUnits.find(u => token.endsWith(u)) ?? '' ;
    const num = token.slice(0, token.length - unit.length) ;
    return __cssNumberRegex.test(num) ? [Number(num), unit] : null ;
}

// the alpha byte (255 when absent) or -1 for a bad unit
function _cssAlpha(v:Nullable<_CSSValue>):number {
    if (!v) { return 0xFF ; }
    if (v[1] === '%') { return _toByte(v[0] / 100) ; }
    return v[1] === '' ? _toByte(v[0]) : -1 ;
}

function _cssRGBPacked(values:_CSSValue[], legacy:boolean, A:uint8):number {
    const [r, g, b] = values ;
    if (legacy && (g[1] !== r[1] || b[1] !== r[1])) { return -1 ; } // the legacy syntax does not mix numbers and percentages
    if (!_isCSSChannel(r) || !_isCSSChannel(g) || !_isCSSChannel(b)) { return -1 ; }
    return _packRGBA(_cssChannel(r), _cssChannel(g), _cssChannel(b), A) ;
}

function _isCSSChannel(v:_CSSValue):boolean { return v[1] === '' || v[1] === '%' ; }
function _cssChannel(v:_CSSValue):uint8 { return _channelByte(v[1] === '%' ? v[0] * 255 / 100 : v[0]) ; }

function _cssHSLPacked(values:_CSSValue[], legacy:boolean, A:uint8):number {
    const [h, s, l] = values ;
    const factor = __cssHueFactors[h[1]] ;
    if (factor === undefined || !_isCSSPercent(s, legacy) || !_isCSSPercent(l, legacy)) { return -1 ; }
    const hue = h[0] * factor ;
    return _hslToPacked(Number.isFinite(hue) ? hue : 0, s[0] / 100, l[0] / 100, A) ;
}

function _isCSSPercent(v:_CSSValue, legacy:boolean):boolean { return v[1] === '%' || (!legacy && v[1] === '') ; }

// HSL to packed RGBA bytes (see _packRGBA()) with the CSS Color 4 algorithm : h in degrees (finite),
// s and l in [0, 1] (clamped), the channels rounded to the nearest byte
function _hslToPacked(h:number, s:number, l:number, A:uint8):number {
    h = ((h % 360) + 360) % 360 ;
    s = _component(s) ;
    l = _component(l) ;
    const a = s * Math.min(l, 1 - l) ;
    const f = (n:number):uint8 => {
        const k = (n + h / 30) % 12 ;
        return _channelByte(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))) ;
    } ;
    return _packRGBA(f(0), f(8), f(4), A) ;
}

function _isShortRGB(R:uint8, G:uint8, B:uint8) {
    return (R >> 4 & 0x0f) === (R & 0x0f) && 
           (G >> 4 & 0x0f) === (G & 0x0f) &&
           (B >> 4 & 0x0f) === (B & 0x0f) ;
}

function _colorToShortCSS(R:uint8, G:uint8, B:uint8, uppercase?:Nullable<boolean>):string {
    const lc = !uppercase ;
    return `#${__hex1(R, lc)}${__hex1(G, lc)}${__hex1(B, lc)}` ;
}
export type TSColorConstructor = new (colorSpace:TSColorSpace, channels:number[], alpha:number, name?:string) => TSColor;

function _colorToStandardCSS(R:uint8, G:uint8, B:uint8, A?:Nullable<uint8>, uppercase?:Nullable<boolean>):string {
    const lc = !uppercase ;
    return $ok(A) ? `#${__hex2(R, lc)}${__hex2(G, lc)}${__hex2(B, lc)}${__hex2(A!, lc)}`
                  : `#${__hex2(R, lc)}${__hex2(G, lc)}${__hex2(B, lc)}`
}

function _component(x:number):number { return Number.isNaN(x) ? 0 : Math.min(1, Math.max(0, x)) ; }
// a finite RGB channel (or alpha) clamped to [0, 255] and rounded to the nearest integer
function _channelByte(x:number):uint8 { return Math.round(Math.min(UINT8_MAX, Math.max(UINT8_MIN, x))) as uint8 ; }
function _allFinite(...values:any[]):boolean { return values.every(v => $isnumber(v)) ; }
function _defaultOpacity(opacity:Nullable<number>):number { return $ok(opacity) ? opacity! : 1 ; }

// hue in sextants (before the * 60 and the negative values correction)
// max is the greatest RGB component and delta the difference between the greatest and the smallest one
function _hue(r:number, g:number, b:number, max:number, delta:number):number {
    if (!delta) { return 0 ; }
    if (max === r) { return (g - b) / delta ; }
    if (max === g) { return 2 + (b - r) / delta ; }
    return 4 + (r - g) / delta ;
}

function _cmykLighter(X:number):number { X = _component(X) ; return -(X*X)/3.0+5.0*(X)/6.0 ; }
function _cmykDarker(X:number):number  { X = _component(X) ; return 2*(X*X)/3.0+X/2.0+0.25 ; }

function _rgbLighter(X:number):uint8   { return _toByte(_cmykDarker(_toUnit(X))) ; }
function _rgbDarker(X:number):uint8    { return _toByte(_cmykLighter(_toUnit(X))) ; }

function _sameComponents(a:number[], b:number[]):boolean { return a.every((v, i) => Math.abs(v - b[i]) < 1e-9) ; }

// [0 .. 1] component (or opacity) to [0 .. 255] byte, and back
function _toByte(x:number):uint8 { return Math.round(_component(x) * 255) as uint8 ; }
function _toUnit(v:number):number { return v / 255 ; }
