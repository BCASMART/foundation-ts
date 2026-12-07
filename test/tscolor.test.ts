import { $round } from '../src/number';
import { TSColor, TSColorSpace, TSToGrayScaleMode } from '../src/tscolor';
import { TSParser } from '../src/tsparser';
import { TSTest } from '../src/tstester';
import { $inspect } from '../src/utils';
import { Ascending, Descending, Same, uint8 } from '../src/types';

// TOTO

export const colorGroups = [

TSTest.group("TSColor class ", async (group) => {
    const yellowRGB = TSColor.rgb('Yellow') ;
    const yellowCMYK = TSColor.yellow() ;
    const realGray = TSColor.grayscale(0.5) ;
    const rgbGray = TSColor.rgbcomponents(0.5,0.5,0.5) ;
    const cmykGray = TSColor.cmyk(0,0,0,0.5) ;

    const [H1,S1,B1] = yellowRGB.hsb() ;
    const [H2,S2,L2] = yellowRGB.hsl() ;
    const [H3,S3,B3] = yellowCMYK.hsb() ;
    const [H4,S4,L4] = yellowCMYK.hsl() ;
    const [H5,S5,B5] = realGray.hsb() ;
    const [H6,S6,B6] = rgbGray.hsb() ;
    
    group.unary("TSColors creation", async(t) => {
        t.expect0(TSColor.rgb('ff0')).is(yellowRGB) ;
        t.expect1(TSColor.rgb('#ff0')).is(yellowRGB) ;
        t.expect2(TSColor.rgb('ffff00')).is(yellowRGB) ;
        t.expect3(TSColor.rgb('#ffff00')).is(yellowRGB) ;
        t.expect4(TSColor.rgb('#FffF00')).is(yellowRGB) ;
        t.expect5(TSColor.rgb('#ffff00ff')).is(yellowRGB) ;
        t.expect6(TSColor.rgb('#FFFF00FF')).is(yellowRGB) ;
        t.expect7(TSColor.rgb(0xffff00)).is(yellowRGB) ;
        t.expect8(TSColor.rgb(255,255,0)).is(yellowRGB) ;
        t.expect9(TSColor.rgb(255,255,0,255)).is(yellowRGB) ;
        t.expectA(TSColor.rgbcomponents(1,1,0)).is(yellowRGB) ;
        t.expectB(TSColor.rgbcomponents(1,1,0,1)).is(yellowRGB) ;
        t.expectC(TSColor.rgb(0xffff00)).is(yellowRGB) ;
        t.expectD(TSColor.cmyk(0, 0, 1, 0)).is(yellowCMYK) ;
        t.expectE(yellowRGB.colorSpace).is(TSColorSpace.RGB) ;
        t.expectF(yellowCMYK.colorSpace).is(TSColorSpace.CMYK) ;
        t.expectG(realGray.colorSpace).is(TSColorSpace.Grayscale) ;
        t.expectH(TSColor.rgb("cyan").toString()).is("#00ffff") ;
        t.expectI(TSColor.rgb("darkgrey").toString()).is("#a9a9a9") ;
        t.expectJ(TSColor.rgb("darkslategray").toString()).is("#2f4f4f") ;
        t.expectK(TSColor.rgb("dimgrey").toString()).is("#696969") ;
        t.expectL(TSColor.rgb("grey").toString()).is("#808080") ;
    }) ;

    group.unary("TSColors similaryty", async(t) => {
        t.expect0(yellowRGB.isSimilar(yellowRGB)).true() ;
        t.expect1(yellowCMYK.isSimilar(yellowCMYK)).true() ;
        t.expect2(yellowCMYK.isSimilar(yellowRGB)).true() ;
        t.expect3(yellowRGB.isSimilar(yellowCMYK)).true() ;
        t.expect4(TSColor.rgb('blue').isSimilar(TSColor.blue())).true() ;
        t.expect5(TSColor.blue().isSimilar(TSColor.rgb('blue'))).true() ;
        t.expect6(TSColor.rgb('red').isSimilar(TSColor.red())).true() ;
        t.expect7(TSColor.red().isSimilar(TSColor.rgb('red'))).true() ;
        t.expect8(TSColor.rgb('green').isSimilar(TSColor.green())).true() ;
        t.expect9(TSColor.green().isSimilar(TSColor.rgb('green'))).true() ;
        t.expectA(TSColor.cmyk(0,0,0,0.5).isSimilar(realGray)).true() ;
        t.expectB(realGray.isSimilar(TSColor.rgb(128,128,128))).true() ; // 0.5 * 255 = 127.5 is rounded to 128
        t.expectC(realGray.isSimilar(rgbGray)).true() ;
    }) ;

    group.unary("TSColors conversion equality", async(t) => {
        t.expect0(yellowCMYK.toRGB()).is(yellowRGB) ;
        t.expect1(yellowRGB.toCMYK()).is(yellowCMYK) ;
        t.expect2(realGray.toCMYK()).is(cmykGray) ;
        t.expect3(realGray.toRGB()).is(rgbGray) ;
        t.expect4(cmykGray.toGrayscale()).is(realGray) ;
        t.expect5(rgbGray.toGrayscale().isSimilar(realGray)).true() ; // the gray of rgb(128,128,128) is 128/255, not 0.5
    }) ;

    group.unary("TSColors names", async(t) => {
        t.expect0(TSColor.rgb('red').name).is('red') ;
        t.expect1(TSColor.red().name).is('') ;
        t.expect2(TSColor.rgb('White').name).is('white') ;
        t.expect3(TSColor.rgb('#fff').name).is('white') ;
        t.expect4(TSColor.rgb('#FFFFFF').name).is('white') ;
        t.expect5(TSColor.rgb('fff').name).is('white') ;
        t.expect6(TSColor.rgb('FFFFFF').name).is('white') ;
        t.expect7(TSColor.rgb('#FFFFFFFF').name).is('white') ;
        t.expect8(TSColor.rgb('FFFFFFFF').name).is('white') ;
        t.expect9(TSColor.rgb(0xffffff).name).is('white') ;
        t.expectA(TSColor.rgb(0xffffffff).name).isnot('white') ;
        t.expectB(TSColor.rgbcomponents(1,1,1).name).is('white') ;
        t.expectC(TSColor.cyan().name).is('') ;
        t.expectD(TSColor.rgb('aquamarine').name).is('aquamarine') ;
        t.expectE(TSColor.rgb("#7fffd4").name).is('aquamarine') ;
    }) ;

    group.unary("TSColor HSB/HSL components", async(t) => {
        t.expect0([H1, S1, B1]).is([60,100,100]) ;
        t.expect1([H2, S2, L2]).is([60,100,50]) ;
        t.expect2([H3, S3, B3]).is([60,100,100]) ;
        t.expect3([H4, S4, L4]).is([60,100,50]) ;
        t.expect4([H5, S5, B5]).is([0,0,50]) ;
        t.expect5([H6, S6, B6]).is([0,0,50]) ;
        t.expect6(realGray.gray).is(0.5) ;
        t.expect7(rgbGray.gray).is(128/255) ; // no more rounding to a percentage
    }) ;
    group.unary("TSColor.toAlpha() and TSColor.toOpacity()", async(t) => {
        const yaRGB1 = yellowRGB.toAlpha(128 as uint8) ; // 0.5 * 255 = 127.5 is rounded to 128
        const yaRGB2 = yellowRGB.toOpacity(0.5) ;

        t.expect0(yaRGB2).is(yaRGB1) ;
    }) ;

    group.unary('TSColor luminosity and luminance', async(t) => {
        const decimals = 2 ;
        const luminance = $round(0.15 + 0.295 + 0.055, decimals) ;
        const luminosity = $round(0.105 + 0.36 + 0.035, decimals) ;

        t.expect0(realGray.isPale).false() ;
        t.expect1(rgbGray.isPale).false() ;
        t.expect2(cmykGray.isPale).false() ;
        t.expect3(realGray.luminance.round(decimals)).is(luminance) ;
        t.expect4(rgbGray.luminance.round(decimals)).is(luminance) ;
        t.expect5(cmykGray.luminance.round(decimals)).is(luminance) ;
        t.expect6(realGray.luminosity.round(decimals)).is(luminosity) ;
        t.expect7(rgbGray.luminosity.round(decimals)).is(luminosity) ;
        t.expect8(cmykGray.luminosity.round(decimals)).is(luminosity) ;
    }) ;

    group.unary('TSColor toString()', async(t) => {
        t.expect0(yellowRGB.toString()).is('#ffff00') ;
        t.expect1(yellowRGB.toString({ uppercase:true})).is('#FFFF00') ;
        t.expect2(yellowCMYK.toString({ uppercase:true, colorSpace:TSColorSpace.RGB})).is('#FFFF00') ;
        t.expect3(yellowCMYK.toString({ uppercase:true, colorSpace:TSColorSpace.RGB, shortestCSS:true})).is('#FF0') ;
        t.expect4(yellowCMYK.toString()).is('cmyk(0,0,1,0)') ;
        t.expect5(yellowRGB.toString({ rgbaCSSLike:true })).is('#ffff00ff') ;
        t.expect6(yellowRGB.toOpacity(0.5).toString({ rgbaCSSLike:true })).is('#ffff0080') ; // like CSS: 50% gives 80
    }) ;

    group.unary('TSColor $inspect()', async(t) => {
        t.expect0($inspect(yellowRGB)).is('<RGB 255 255 0/255>') ;
        t.expect1($inspect(TSColor.cmyk(0.1, 0.2, 0.3, 0.4))).is('<CMYK 0.1 0.2 0.3 0.4/1>') ; // there was a comma after M
        t.expect2($inspect(TSColor.grayscale(0.75, 0.5))).is('<GRAY 0.75/0.5>') ;
    }) ;
}),

TSTest.group("TSColor — named colours, channels, numeric & JSON forms", async (group) => {
    const red  = TSColor.rgb(255, 0, 0) ;
    const navy = TSColor.rgb(0, 0, 128) ;
    const gray = TSColor.grayscale(0.5) ;
    const cyan = TSColor.cyan() ;

    group.unary('static named colours', async (t) => {
        t.expect0(TSColor.black().rgb()).is([0, 0, 0]) ;
        t.expect1(TSColor.white().rgb()).is([255, 255, 255]) ;
        t.expect2(TSColor.magenta().rgb()).is([255, 0, 255]) ;
        t.expect3(TSColor.red().rgb()).is([255, 0, 0]) ;
        t.expect4(TSColor.green().rgb()).is([0, 255, 0]) ;
        t.expect5(TSColor.blue().rgb()).is([0, 0, 255]) ;
        t.expect6(TSColor.cyan().rgb()).is([0, 255, 255]) ;
        t.expect7(TSColor.yellow().rgb()).is([255, 255, 0]) ;
    }) ;

    group.unary('channel getters', async (t) => {
        t.expect0([red.red, red.green, red.blue]).is([255, 0, 0]) ;
        t.expect1([red.alpha, red.transparency]).is([255, 0]) ;
        t.expect2(red.toAlpha(128 as uint8).transparency).is(127) ;
        t.expect3([cyan.cyan, cyan.magenta, cyan.yellow, cyan.black]).is([1, 0, 0, 0]) ;
        t.expect4(gray.gray).is(0.5) ;
        t.expect5(red.opacity).is(1) ;
        t.expect6(gray.opacity).is(1) ;
    }) ;

    group.unary('valueOf / toUnsigned / toNumber', async (t) => {
        t.expect0(red.valueOf()).is(0xff0000) ;
        t.expect1(navy.valueOf()).is(0x000080) ;
        t.expect2(red.toUnsigned()).is(0xff0000) ;
        t.expect3(red.toNumber()).is(0xff0000) ;
        t.expect4(+red).is(0xff0000) ;                       // valueOf via unary plus
    }) ;

    group.unary('toJSON / toArray per colour space', async (t) => {
        t.expect0(red.toJSON()).is('#ff0000') ;
        t.expect1(red.toArray()).is([255, 0, 0, 255]) ;
        t.expect2(gray.toJSON()).is({ grayscale:0.5, opacity:1 }) ;
        t.expect3(cyan.toJSON()).is({ cyan:1, magenta:0, yellow:0, black:0, opacity:1 }) ;
    }) ;

    group.unary('compare / clone', async (t) => {
        t.expect0(red.compare(TSColor.rgb(255, 0, 0))).is(Same) ;
        t.expect1(navy.compare(red)).is(Ascending) ;         // 0x80 < 0xff0000
        t.expect2(red.compare(navy)).is(Descending) ;
        t.expect3(red.compare('x')).is(undefined) ;
        t.expect4(red.clone() === red).true() ;              // immutable -> identity
    }) ;

    group.unary('lighterColor / darkerColor / matchingColor', async (t) => {
        // grayscale: lighter is brighter, darker is dimmer
        t.expect0(gray.lighterColor().gray > 0.5).true() ;
        t.expect1(gray.darkerColor().gray < 0.5).true() ;
        t.expect2(gray.lightestColor().gray >= gray.lighterColor().gray).true() ;
        t.expect3(gray.darkestColor().gray <= gray.darkerColor().gray).true() ;
        // CMYK path
        t.expect4(cyan.lighterColor().luminance > cyan.luminance).true() ;
        t.expect5(cyan.darkerColor().luminance < cyan.luminance).true() ;
        // matchingColor: pale -> darkest, dark -> lightest
        t.expect6(TSColor.white().isPale).true() ;
        t.expect7(TSColor.white().matchingColor().luminance < TSColor.white().luminance).true() ;
        t.expect8(navy.isPale).false() ;
        t.expect9(navy.matchingColor().luminance > navy.luminance).true() ;
    }) ;
}),

TSTest.group("TSColor — CMYK / grayscale spaces, factories guards & toString forms", async (group) => {
    group.unary('factory guards & fallbacks', async (t) => {
        t.expect0(TSColor.fromString('notacolor')).null() ;
        t.expect1(TSColor.rgb({} as any).toString()).is('#000000') ;             // bad single param -> black
        // since 1.8.14, a parameter which is not a finite number gives the black of the color space (it used to throw)
        t.expect2(TSColor.rgbcomponents('x' as any, 0, 0)).strictis(TSColor.rgb(0, 0, 0)) ;
        t.expect3(TSColor.cmyk('x' as any, 0, 0, 0)).strictis(TSColor.cmyk(0, 0, 0, 1)) ;
        t.expect4(TSColor.grayscale('x' as any)).strictis(TSColor.grayscale(0)) ;
    }) ;

    group.unary('CMYK color space', async (t) => {
        const c = TSColor.cmyk(0.1, 0.2, 0.3, 0.4) ;
        t.expect0(c.colorSpace).is(TSColorSpace.CMYK) ;
        t.expect1($round(c.cyan, 2)).is(0.1) ;
        t.expect2($round(c.black, 2)).is(0.4) ;
        t.expect3(c.opacity).is(1) ;
        t.expect4(c.toString()).is('cmyk(0.1,0.2,0.3,0.4)') ;
        t.expect5(TSColor.cmyk(0.1, 0.2, 0.3, 0.4, 0.5).toString()).is('cmyka(0.1,0.2,0.3,0.4,0.5)') ;
    }) ;

    group.unary('grayscale color space', async (t) => {
        const g = TSColor.grayscale(0.5) ;
        t.expect0(g.colorSpace).is(TSColorSpace.Grayscale) ;
        t.expect1($round(g.gray, 2)).is(0.5) ;
        t.expect2(g.toString()).is('gray(0.5)') ;
        t.expect3(TSColor.grayscale(0.5, 0.5).toString()).is('gray(0.5, 0.5)') ;
        t.expect4(g.toGrayscale()).is(g) ;                                       // already grayscale -> identity
    }) ;

    group.unary('rgba() string form & darker/darkest chain', async (t) => {
        t.expect0(TSColor.rgb(10, 20, 30, 128).toString().startsWith('rgba(10,20,30,0.50')).true() ;
        const grey = TSColor.rgb(100, 100, 100) ;
        t.expect1(grey.darkerColor().toString()).is('#464646') ;
        t.expect2(grey.darkestColor().toString()).is('#343434') ; // 51.93 is rounded to 52 (0x34)
    }) ;

    group.unary('CMYK/Grayscale colors are cached : identity, discrimination, quantization', async (t) => {
        // same arguments -> same object instance (dedup via the packed-integer
        // cache key). NOTE: t.expect(...).is() checks value equality (isEqual()),
        // not identity, so these use plain === comparisons instead.
        t.expect0(TSColor.cmyk(0.2, 0.4, 0.6, 0.1)).strictis(TSColor.cmyk(0.2, 0.4, 0.6, 0.1)) ;
        t.expect1(TSColor.grayscale(0.5)).strictis(TSColor.grayscale(0.5)) ;

        // static factories always pass the same literals -> singletons
        t.expect2(TSColor.red()).strictis(TSColor.red()) ;
        t.expect3(TSColor.black()).strictis(TSColor.black()) ;
        t.expect4(TSColor.white()).strictis(TSColor.white()) ;
        t.expect5(TSColor.cyan()).strictis(TSColor.cyan()) ;

        // different C/M/Y/K or opacity -> different (uncached) instances
        const base = TSColor.cmyk(0.2, 0.4, 0.6, 0.1) ;
        t.expect6(base).strictnotis(TSColor.cmyk(0.2, 0.4, 0.6, 0.2)) ;
        t.expect7(base).strictnotis(TSColor.cmyk(0.2, 0.4, 0.6, 0.1, 0.5)) ;

        // Grayscale is stored internally as CMYK with C=M=Y=0, so a Grayscale
        // color and a CMYK color with the exact same channel numbers must stay
        // two distinct objects : colorSpace is part of their identity (it drives
        // compare()/isEqual()'s fast path and toString()'s output format).
        const gray = TSColor.grayscale(0.7) ;          // K = 1-0.7
        const cmykEquivalent = TSColor.cmyk(0, 0, 0, 0.3) ;
        t.expect8(gray).strictnotis(cmykEquivalent) ;
        t.expect9(gray.colorSpace).is(TSColorSpace.Grayscale) ;
        t.expectA(cmykEquivalent.colorSpace).is(TSColorSpace.CMYK) ;

        // 10-bit quantization merges float-jitter near-duplicates (1-0.7 !== 0.3
        // at full double precision) into the same cached instance, on purpose.
        t.expectB(TSColor.cmyk(0, 0, 0, 1 - 0.7)).strictis(TSColor.cmyk(0, 0, 0, 0.3)) ;

        // caching never breaks value equality, regardless of object identity
        t.expectC(base.isEqual(TSColor.cmyk(0.2, 0.4, 0.6, 0.1))).true() ;
        t.expectD(gray.isEqual(cmykEquivalent)).false() ;
    }) ;

    group.unary('logColorCache() does not throw', async (t) => {
        t.expect0(() => TSColor.logColorCache()).doesNotThrow() ;
    
    group.unary('exact conversions between [0..255] bytes and [0..1] components', async (t) => {
        let rgbComponentsErrors = 0, opacityErrors = 0, grayErrors = 0, cmykErrors = 0 ;
        for (let k = 0 ; k < 256 ; k++) {
            if (TSColor.rgbcomponents(k/255, k/255, k/255).red !== k) { rgbComponentsErrors++ ; }
            if (TSColor.rgb(255, 255, 255, k).toOpacity(k/255).alpha !== k) { opacityErrors++ ; }
            if (TSColor.rgb(k, k, k).toGrayscale().toRGB().red !== k) { grayErrors++ ; }
        }
        for (let r = 0 ; r < 256 ; r += 15) {
            for (let g = 0 ; g < 256 ; g += 15) {
                for (let b = 0 ; b < 256 ; b += 15) {
                    const color = TSColor.rgb(r, g, b, (r + b) % 256) ;
                    const back = color.toCMYK().toRGB() ;
                    if (back.red !== r || back.green !== g || back.blue !== b || back.alpha !== color.alpha) { cmykErrors++ ; }
                }
            }
        }
        t.expect0(rgbComponentsErrors).is(0) ;
        t.expect1(opacityErrors).is(0) ;
        t.expect2(grayErrors).is(0) ;
        t.expect3(cmykErrors).is(0) ;   // there were 47% of wrong conversions
        t.expect4(TSColor.rgbcomponents(0.5, 0.5, 0.5).red).is(128) ;
        t.expect5(TSColor.cmyk(0.2, 0.4, 0.6, 0.1, 0.5).toRGB().opacity).is(128/255) ;
    }) ;

    group.unary('opacity is kept and normalized in all color spaces', async (t) => {
        t.expect0(TSColor.rgb(10, 20, 30, 128).toGrayscale().alpha).is(128) ;   // was lost (opaque)
        t.expect1(TSColor.grayscale(0.5, 2).opacity).is(1) ;                    // was 2
        t.expect2(TSColor.grayscale(0.5, -1).opacity).is(0) ;
        const c1 = TSColor.cmyk(0.1, 0.2, 0.3, 0.4, 0.5) ;
        t.expect3(c1.isSimilar(c1.toRGB().toCMYK())).true() ;
        t.expect4(c1.toArray()).is([0.1, 0.2, 0.3, 0.4, 0.5]) ;
        t.expect5(TSColor.rgb(1, 2, 3, 4).toArray()).is([1, 2, 3, 4]) ;
        t.expect6(TSColor.rgb(1, 2, 3, 4).toJSON()).is({ red:1, green:2, blue:3, alpha:4 }) ;
    }) ;

    group.unary('the CMYK cache never changes the asked components', async (t) => {
        t.expect0(TSColor.cmyk(0.1, 0, 0, 0).cyan).is(0.1) ;
        t.expect1(TSColor.cmyk(0.1001, 0, 0, 0).cyan).is(0.1001) ;              // used to be 0.1 (the cached color)
        t.expect2(TSColor.cmyk(0, 0, 0, 1 - 0.7)).strictis(TSColor.cmyk(0, 0, 0, 0.3)) ; // computation jitters are merged
    }) ;

    group.unary('toOpacity() of CMYK and grayscale colors', async (t) => {
        const c = TSColor.cmyk(0.1, 0.2, 0.3, 0.4, 0.5) ;
        t.expect0(c.toOpacity(0.5)).is(c) ;                        // the same opacity gives the same color
        const c2 = c.toOpacity(0.25) ;
        t.expect1(c2.colorSpace).is(TSColorSpace.CMYK) ;           // a new opacity keeps the color space...
        t.expect2(c2.opacity).is(0.25) ;
        t.expect3(c2.cmykComponents()).is([0.1, 0.2, 0.3, 0.4]) ;  // ...and the components
        const g = TSColor.grayscale(0.3, 0.8) ;
        t.expect4(g.toOpacity(0.8)).is(g) ;
        const g2 = g.toOpacity(0.2) ;
        t.expect5(g2.colorSpace).is(TSColorSpace.Grayscale) ;
        t.expect6(g2.opacity).is(0.2) ;
        t.expect7($round(g2.gray, 6)).is(0.3) ;
        t.expect8(g.toAlpha(51 as uint8).opacity).is(0.2) ;                 // toAlpha() of a non RGB color uses toOpacity()
    }) ;

    group.unary('toGrayscale() modes', async (t) => {
        const c = TSColor.rgb(100, 150, 200, 102) ;
        const brightness = c.toGrayscale() ;
        t.expect0(brightness.colorSpace).is(TSColorSpace.Grayscale) ;
        t.expect1(brightness.gray).is(200/255) ;                   // the greatest component
        t.expect2(c.toGrayscale(TSToGrayScaleMode.Brightess).gray).is(brightness.gray) ;
        t.expect3(c.toGrayscale(TSToGrayScaleMode.Luminosity).gray).is(c.luminosity) ;
        t.expect4(c.toGrayscale(TSToGrayScaleMode.Luminance).gray).is(c.luminance) ;
        t.expect5(c.toGrayscale(TSToGrayScaleMode.Luminosity).opacity).is(0.4) ;   // the opacity is kept
        t.expect6($round(c.luminosity, 4)).is($round((0.21*100 + 0.72*150 + 0.07*200)/255, 4)) ;
        t.expect7(brightness.toGrayscale(TSToGrayScaleMode.Luminance)).is(brightness) ; // already a grayscale color
    }) ;

    group.unary('out of range channels are clamped, hue of green and blue colors, short hex strings', async (t) => {
        // since 1.8.14, the finite channels are clamped to [0, 255] and rounded (they used to give black)
        t.expect0(TSColor.rgb(256, 0, 0)).strictis(TSColor.rgb(255, 0, 0)) ;
        t.expect1(TSColor.rgb(-1, 0, 0)).strictis(TSColor.rgb(0, 0, 0)) ;
        t.expect2(TSColor.rgb(1.5, 2, 3).rgb()).is([2, 2, 3]) ;
        t.expect3(TSColor.rgb(1, 2, 3, 300)).strictis(TSColor.rgb(1, 2, 3)) ;
        // the hue when the greatest component is the green or the blue one
        t.expect4(TSColor.rgb(10, 200, 30).hsl()).is([126, 90, 41]) ;   // 63% of saturation before 1.8.14
        t.expect5(TSColor.rgb(10, 200, 30).hsb()).is([126, 95, 78]) ;
        t.expect6(TSColor.rgb(10, 30, 200).hsl()).is([234, 90, 41]) ;   // idem
        t.expect7(TSColor.rgb(10, 30, 200).hsb()).is([234, 95, 78]) ;
        // a short hex string which is not a cached color is parsed
        const s = TSColor.fromString('#a1c') ;
        t.expect8(s?.rgb()).is([0xaa, 0x11, 0xcc]) ;
        t.expect9(s?.toString()).is('#aa11cc') ;
        t.expectA(TSColor.fromString('B2D')?.rgb()).is([0xbb, 0x22, 0xdd]) ;
        // #rgba (CSS Color 4) is #rrggbbaa, it was not recognized
        const a = TSColor.fromString('#a1c8') ;
        t.expectB(a?.rgb()).is([0xaa, 0x11, 0xcc]) ;
        t.expectC(a?.alpha).is(0x88) ;
        t.expectD(TSColor.fromString('#A1C8')).is(TSColor.fromString('#aa11cc88')) ;
        t.expectE(TSColor.fromString('a1c8')).null() ;  // without '#', 4 digits are not a color
        t.expectF(TSColor.fromString('#a1cg')).null() ;
    }) ;

    group.unary('rgb() / toAlpha() errors and isSimilar() alpha', async (t) => {
        const C = TSColor as any ;
        t.expect0(() => C.rgb()).toThrow('TSColor.rgb() : Bad parameters') ;
        t.expect1(() => C.rgb(1, 2)).toThrow('TSColor.rgb() : Bad parameters') ;
        t.expect2(() => C.rgb(1, 2, 3, 4, 5)).toThrow('TSColor.rgb() : Bad parameters') ;
        const red = TSColor.rgb(255, 0, 0) ;
        t.expect3(() => red.toAlpha(256 as uint8)).toThrow('TSColor.toAlpha() : Bad alpha parameter 256') ;
        t.expect4(() => red.toAlpha(-1 as uint8)).toThrow('TSColor.toAlpha() : Bad alpha parameter -1') ;
        t.expect5(red.isSimilar(red.toAlpha(128 as uint8))).false() ;     // same RGB bytes, other alpha
        t.expect6(red.isSimilar('red' as any)).false() ;                  // not a color
        t.expect7(red.isSimilar(TSColor.rgb('#FF0000'))).true() ;
    }) ;
}) ;
}),

TSTest.group("TSColor — invalid and out of range parameters (1.8.14)", async (group) => {
    group.unary('not finite parameters give the shared black of the color space', async (t) => {
        const rgbBlack = TSColor.rgb(0, 0, 0) ;
        const cmykBlack = TSColor.cmyk(0, 0, 0, 1) ;
        const grayBlack = TSColor.grayscale(0) ;
        t.expect0(rgbBlack.colorSpace).is(TSColorSpace.RGB) ;
        t.expect1(cmykBlack.colorSpace).is(TSColorSpace.CMYK) ;
        t.expect2(grayBlack.colorSpace).is(TSColorSpace.Grayscale) ;
        t.expect3(TSColor.black()).strictis(grayBlack) ;
        const bads:any[] = [NaN, Infinity, -Infinity, 'x', null, Symbol('s')] ;
        for (const v of bads) {
            const l = String(v) ;
            t.expect(TSColor.cmyk(v, 0, 0, 0), `cmyk C=${l}`).strictis(cmykBlack) ;
            t.expect(TSColor.cmyk(0, 0, 0, v), `cmyk K=${l}`).strictis(cmykBlack) ;
            t.expect(TSColor.grayscale(v), `grayscale ${l}`).strictis(grayBlack) ;
            t.expect(TSColor.rgbcomponents(0, v, 0), `rgbcomponents ${l}`).strictis(rgbBlack) ;
            t.expect(TSColor.rgb(0, 0, v), `rgb B=${l}`).strictis(rgbBlack) ;
            t.expect(TSColor.rgb(0, 0, 0, v), `rgb A=${l}`).strictis(rgbBlack) ;
            if (v !== null) {
                t.expect(TSColor.cmyk(0.5, 0, 0, 0, v), `cmyk opacity=${l}`).strictis(cmykBlack) ;
                t.expect(TSColor.grayscale(0.5, v), `grayscale opacity=${l}`).strictis(grayBlack) ;
                t.expect(TSColor.rgbcomponents(1, 0, 0, v), `rgbcomponents opacity=${l}`).strictis(rgbBlack) ;
            }
        }
    }) ;

    group.unary('absent opacity means 1, finite values are clamped', async (t) => {
        t.expect0(TSColor.cmyk(0.1, 0, 0, 0, null as any).opacity).is(1) ;
        t.expect1(TSColor.grayscale(0.5, undefined).opacity).is(1) ;
        t.expect2(TSColor.rgbcomponents(1, 0, 0, null as any).alpha).is(255) ;
        t.expect3(TSColor.cmyk(2, -1, 0.5, 0)).strictis(TSColor.cmyk(1, 0, 0.5, 0)) ;
        t.expect4(TSColor.cmyk(0, 0, 0, 0, 5).opacity).is(1) ;
        t.expect5(TSColor.grayscale(3)).strictis(TSColor.grayscale(1)) ;
        t.expect6(TSColor.grayscale(-2, -1).opacity).is(0) ;
        t.expect7(TSColor.rgbcomponents(2, -1, 0.5).rgb()).is([255, 0, 128]) ;
    }) ;

    group.unary('rgb(R, G, B, A) clamps and rounds its finite channels', async (t) => {
        t.expect0(TSColor.rgb(300, 0, 0)).strictis(TSColor.rgb(255, 0, 0)) ;
        t.expect1(TSColor.rgb(300, 0, 0)).strictis(TSColor.rgb('red')) ;
        t.expect2(TSColor.rgb(-5, 0, 0)).strictis(TSColor.rgb(0, 0, 0)) ;
        t.expect3(TSColor.rgb(127.5, 0, 0).rgb()).is([128, 0, 0]) ;
        t.expect4(TSColor.rgb(127.4, 0, 0).rgb()).is([127, 0, 0]) ;
        t.expect5(TSColor.rgb(1, 2, 3, 300).alpha).is(255) ;
        t.expect6(TSColor.rgb(1, 2, 3, -1).alpha).is(0) ;
    }) ;

    group.unary('rgb(number) and rgb(string) still give black, wrong argument count still throws', async (t) => {
        const black = TSColor.rgb(0, 0, 0) ;
        t.expect0(TSColor.rgb(-1)).strictis(black) ;
        t.expect1(TSColor.rgb(2**32)).strictis(black) ;
        t.expect2(TSColor.rgb(1.5)).strictis(black) ;
        t.expect3(TSColor.rgb(NaN)).strictis(black) ;
        t.expect4(TSColor.rgb('notacolor')).strictis(black) ;
        t.expect5(TSColor.rgb('')).strictis(black) ;
        t.expect6(() => (TSColor as any).rgb(1, 2)).toThrow('TSColor.rgb() : Bad parameters') ;
    }) ;
}),

TSTest.group("TSColor — fromString() of empty strings", async (group) => {
    group.unary('empty or whitespace only strings give no color', async (t) => {
        t.expect0(TSColor.fromString('')).null() ;
        t.expect1(TSColor.fromString('   ')).null() ;
        t.expect2(TSColor.fromString(' \t\n ')).null() ;
        t.expect3(TSColor.fromString(null)).null() ;
        t.expect4(TSColor.fromString(undefined)).null() ;
    }) ;
}),

TSTest.group("TSColor — color caches (1.8.14)", async (group) => {
    // the cache of the colors is global : each test fills it when it needs to, so that the tests do not
    // depend on the order of the groups. 3 x 4096 distinct colors make at least 2048 insertions, which
    // evict all the colors cached before (the cache is a fifo of 2048 colors)
    const fill = (seed:number) => {
        for (let i = 0 ; i < 4096 ; i++) {
            TSColor.rgb(i & 0xff, i >> 8, seed & 0xff, 77) ;
            TSColor.cmyk((i & 1023) / 1023, (i >> 10) / 1023, (seed & 0xff) / 255, 0.5) ;
            TSColor.grayscale((i & 1023) / 1023, 0.2 + (i >> 10) / 1023) ;
        }
    } ;
    const hex = (v:number) => v.toString(16).padStart(2, '0') ;
    const webColors:Record<string, string> = (TSColor as any).__TSWebColorNames ; // private table of the web colors

    group.unary('the web named colors are permanent, through all their spellings and numeric equivalents', async (t) => {
        const before = new Map<string, TSColor>() ;
        for (const name of Object.keys(webColors)) { before.set(name, TSColor.rgb(name)) ; }
        fill(1) ;
        let wrong = 0, notPermanent = 0, count = 0 ;
        for (const [name, color] of before) {
            const [R, G, B] = color.rgb() ;
            const h = hex(R) + hex(G) + hex(B) ;
            if (TSColor.rgb(name) !== color || TSColor.fromString(name.toUpperCase()) !== color) { wrong++ ; }
            // the numeric forms give the instance of the last name of this color (eg. cyan for aqua)
            const byKey = TSColor.rgb(R, G, B) ;
            const forms = ['#' + h, h, '#' + h + 'ff', h + 'ff', '#' + h.toUpperCase(), ` #${h} `].map(x => TSColor.fromString(x)) ;
            if (h[0] === h[1] && h[2] === h[3] && h[4] === h[5]) {
                const short = h[0] + h[2] + h[4] ;
                forms.push(TSColor.fromString('#' + short), TSColor.fromString(short), TSColor.fromString('#' + short + 'f')) ;
            }
            forms.push(TSColor.rgb(R, G, B, 255), TSColor.rgb((R << 16) | (G << 8) | B), TSColor.rgbcomponents(R / 255, G / 255, B / 255)) ;
            for (const c of forms) {
                count++ ;
                if (c !== byKey) { wrong++ ; }
            }
            if (!byKey.name.length || !byKey.isEqual(color)) { notPermanent++ ; }
        }
        t.expect0(wrong).is(0) ;
        t.expect1(notPermanent).is(0) ;
        t.expect2(count).gt(1300) ; // 1365 forms for the 147 names
        t.expect3(TSColor.rgb('red')).strictis(TSColor.rgb(255, 0, 0)) ;
        t.expect4(TSColor.fromString('#F0F8FF')).strictis(TSColor.rgb('aliceblue')) ;
        t.expect5(TSColor.fromString('f0f8ff')).strictis(TSColor.rgb('aliceblue')) ;
        t.expect6(TSColor.fromString('#f0f8ffff')).strictis(TSColor.rgb('aliceblue')) ;
        t.expect7(TSColor.fromString('#0ff')?.name).is('cyan') ; // aqua and cyan are the same color
        t.expect8(TSColor.fromString('#0ff')?.isEqual(TSColor.rgb('aqua'))).true() ;
        t.expect9(TSColor.rgb('aqua').name).is('aqua') ;
    }) ;

    group.unary('the RGB, CMYK and grayscale blacks are always the same instances', async (t) => {
        const rgbBlack = TSColor.rgb(0, 0, 0) ;
        const cmykBlack = TSColor.cmyk(0, 0, 0, 1) ;
        const grayBlack = TSColor.grayscale(0) ;
        fill(2) ;
        fill(3) ;
        t.expect0(TSColor.rgb(0, 0, 0)).strictis(rgbBlack) ;
        t.expect1(TSColor.rgb('black')).strictis(rgbBlack) ;
        t.expect2(TSColor.fromString('#000')).strictis(rgbBlack) ;
        t.expect3(TSColor.rgbcomponents(0, 0, 0)).strictis(rgbBlack) ;
        t.expect4(TSColor.cmyk(0, 0, 0, 1)).strictis(cmykBlack) ;
        t.expect5(TSColor.cmyk(Number.NaN, 0, 0, 0)).strictis(cmykBlack) ;
        t.expect6(TSColor.grayscale(0)).strictis(grayBlack) ;
        t.expect7(TSColor.black()).strictis(grayBlack) ;
        t.expect8(TSColor.grayscale(Number.NaN)).strictis(grayBlack) ;
        t.expect9([rgbBlack.colorSpace, cmykBlack.colorSpace, grayBlack.colorSpace]).is([TSColorSpace.RGB, TSColorSpace.CMYK, TSColorSpace.Grayscale]) ;
        t.expectA(rgbBlack.name).is('black') ;
    }) ;

    group.unary('a recently used color is the same instance while it is cached, a correct one after', async (t) => {
        fill(4) ;
        const c = TSColor.rgb(1, 2, 3, 4) ;
        const k = TSColor.cmyk(0.11, 0.22, 0.33, 0.44, 0.55) ;
        const g = TSColor.grayscale(0.123, 0.456) ;
        const h = TSColor.rgb(0x12, 0x34, 0x56) ;
        for (let i = 0 ; i < 300 ; i++) { TSColor.rgb(i & 0xff, 9, 9, i >> 8) ; } // fewer than 2048 new colors
        t.expect0(TSColor.rgb(1, 2, 3, 4)).strictis(c) ;
        t.expect1(TSColor.cmyk(0.11, 0.22, 0.33, 0.44, 0.55)).strictis(k) ;
        t.expect2(TSColor.grayscale(0.123, 0.456)).strictis(g) ;
        t.expect3(TSColor.fromString('#123456')).strictis(h) ;
        t.expect4(TSColor.fromString('123456ff')).strictis(h) ;
        t.expect5(TSColor.rgb(0x123456)).strictis(h) ;
        fill(5) ; // c, k, g and h are evicted
        const c2 = TSColor.rgb(1, 2, 3, 4), k2 = TSColor.cmyk(0.11, 0.22, 0.33, 0.44, 0.55), g2 = TSColor.grayscale(0.123, 0.456) ;
        t.expect6(c2).strictnotis(c) ;
        t.expect7(c2.isEqual(c)).true() ;
        t.expect8([c2.red, c2.green, c2.blue, c2.alpha]).is([1, 2, 3, 4]) ;
        t.expect9(k2.isEqual(k)).true() ;
        t.expectA([k2.cyan, k2.magenta, k2.yellow, k2.black, k2.opacity]).is([0.11, 0.22, 0.33, 0.44, 0.55]) ;
        t.expectB(g2.isEqual(g)).true() ;
        t.expectC([g2.gray, g2.opacity]).is([0.123, 0.456]) ;
        t.expectD(TSColor.fromString('#123456')?.isEqual(h)).true() ;
    }) ;

    group.unary('colors beyond the size of the cache are still correct', async (t) => {
        let wrong = 0 ;
        for (let i = 0 ; i < 10000 ; i++) {
            const R = i & 0xff, G = (i >> 8) & 0xff, A = 255 - (i % 7) ;
            const c = TSColor.rgb(R, G, 200, A) ;
            if (c.red !== R || c.green !== G || c.blue !== 200 || c.alpha !== A || c.colorSpace !== TSColorSpace.RGB) { wrong++ ; }
            const k = TSColor.cmyk((i % 1000) / 1000, 0.5, 0, 0.25) ;
            if (k.cyan !== (i % 1000) / 1000 || k.magenta !== 0.5 || k.colorSpace !== TSColorSpace.CMYK) { wrong++ ; }
            const g = TSColor.grayscale((i % 1000) / 1000, 0.75) ;
            if (Math.abs(g.gray - (i % 1000) / 1000) > 1e-12 || g.opacity !== 0.75 || g.colorSpace !== TSColorSpace.Grayscale) { wrong++ ; }
        }
        t.expect0(wrong).is(0) ;
        t.expect1(TSColor.rgb(5, 6, 7).isEqual(TSColor.fromString('#050607'))).true() ;
    }) ;

    group.unary('no collision between the RGB, CMYK and grayscale colors', async (t) => {
        fill(6) ;
        // colors whose channels or keys are "similar" : each color space keeps its own instances
        const pairs:[TSColor, TSColorSpace][] = [
            [TSColor.rgb(0, 0, 0, 0), TSColorSpace.RGB],
            [TSColor.cmyk(0, 0, 0, 0, 0), TSColorSpace.CMYK],
            [TSColor.grayscale(1, 0), TSColorSpace.Grayscale],
            [TSColor.rgb(255, 255, 255), TSColorSpace.RGB],
            [TSColor.cmyk(0, 0, 0, 0), TSColorSpace.CMYK],
            [TSColor.grayscale(1), TSColorSpace.Grayscale],
            [TSColor.rgb(0, 0, 1, 2), TSColorSpace.RGB],
            [TSColor.cmyk(0, 0, 0, 0, 1 / 1023), TSColorSpace.CMYK],
            [TSColor.grayscale(1, 1 / 1023), TSColorSpace.Grayscale],
            [TSColor.cmyk(0, 0, 0, 0.3), TSColorSpace.CMYK],
            [TSColor.grayscale(0.7), TSColorSpace.Grayscale],
        ] ;
        // asked again, in the reverse order
        const again = [
            TSColor.grayscale(0.7), TSColor.cmyk(0, 0, 0, 0.3), TSColor.grayscale(1, 1 / 1023), TSColor.cmyk(0, 0, 0, 0, 1 / 1023),
            TSColor.rgb(0, 0, 1, 2), TSColor.grayscale(1), TSColor.cmyk(0, 0, 0, 0), TSColor.rgb(255, 255, 255),
            TSColor.grayscale(1, 0), TSColor.cmyk(0, 0, 0, 0, 0), TSColor.rgb(0, 0, 0, 0)
        ].reverse() ;
        t.expect0(pairs.map(([c]) => c.colorSpace)).is(pairs.map(([, space]) => space)) ;
        t.expect1(again.map(c => c.colorSpace)).is(pairs.map(([, space]) => space)) ;
        t.expect2(again.every((c, i) => c === pairs[i][0])).true() ;
        t.expect3(new Set(pairs.map(([c]) => c)).size).is(pairs.length) ;
    }) ;

    group.unary('accepted and refused hex strings (parsed without regular expression)', async (t) => {
        // [string, the name (permanent color) or toString() of fromString(string), or null when refused]
        const table:[string, string|null][] = [
            ['#f80', '#ff8800'], ['F80', '#ff8800'], ['#f80c', 'rgba(255,136,0,0.8)'], ['#FF8800', '#ff8800'],
            ['ff8800', '#ff8800'], ['#ff8800cc', 'rgba(255,136,0,0.8)'], ['FF8800CC', 'rgba(255,136,0,0.8)'], ['\t #aBc \n', '#aabbcc'],
            ['\u3000#123\u00a0', '#112233'], ['#0ff', 'cyan'], ['00FFFF', 'cyan'], ['#00ffffff', 'cyan'],
            ['f80c', null], ['#', null], ['##fff', null], ['#ff', null], ['#fffff', null], ['#fffffff', null],
            ['#fffffffff', null], ['fffffffff', null], ['#ggg', null], ['#GGG', null], ['#ff 800', null],
            ['# f80', null], ['+f80', null], ['-f80', null], ['0xf80', null], ['#\uff10\uff10\uff10', null],
            ['#f8\u00e9', null], ['#f80\u200b', '#ff8800'], ['#f80\u0000', null], ['rgb(255,136,0)', '#ff8800'],
        ] ;
        const results = table.map(([s]) => { const c = TSColor.fromString(s) ; return c === null ? null : (c.name.length ? c.name : c.toString()) ; }) ;
        t.expect0(results).is(table.map(([, r]) => r)) ;
        const black = TSColor.rgb(0, 0, 0) ;
        t.expect1(table.filter(([, r]) => r === null).every(([s]) => TSColor.rgb(s) === black)).true() ;
        t.expect2(TSColor.fromString('#0ff')).strictis(TSColor.rgb('cyan')) ;
        t.expect3(TSColor.rgb('\n FF8800CC\t')).strictis(TSColor.rgb(255, 136, 0, 204)) ;
        t.expect4(TSColor.fromString('#ff8800cc')!.alpha).is(204) ;
    }) ;
}),

TSTest.group("TSColor — CSS rgb(), rgba(), hsl() and hsla() notations (1.8.15)", async (group) => {
    group.unary('fromString() reads the legacy and modern syntaxes (values computed by Chromium, Firefox and WebKit)', async (t) => {
        const table:[string, number[]|null][] = [
            ['rgb(255, 0, 0)', [255,0,0,255]], ['rgba(255,0,0,0.5)', [255,0,0,128]], [' RGB( 10 , 20 , 30 )\t', [10,20,30,255]],
            ['rgb(255 0 0 / 50%)', [255,0,0,128]], ['rgb(100%, 50%, 0%)', [255,128,0,255]], ['rgb(50% 128 0)', [128,128,0,255]],
            ['rgb(300, -20, 127.5)', [255,0,128,255]], ['rgba(1,2,3)', [1,2,3,255]], ['rgb(1 2 3 / .3)', [1,2,3,77]],
            ['rgb(1 2 3 / 150%)', [1,2,3,255]], ['rgb(1 2 3 / -1)', [1,2,3,0]], ['rgb(1e2 1.5e1 +3)', [100,15,3,255]],
            ['hsl(120, 100%, 50%)', [0,255,0,255]], ['hsla(120,100%,50%,.3)', [0,255,0,77]], ['hsl(120deg 100% 50% / 0.3)', [0,255,0,77]],
            ['hsl(120 100 50)', [0,255,0,255]], ['HSL(0.5turn 100% 50%)', [0,255,255,255]], ['hsl(3.14159rad 100% 50%)', [0,255,255,255]],
            ['hsl(200grad 100% 50%)', [0,255,255,255]], ['hsl(-120 100% 50%)', [0,0,255,255]], ['hsl(480 100% 25%)', [0,128,0,255]],
            ['hsl(17 63% 41%)', [170,76,39,255]], ['hsl(210 30% 70% / 40%)', [156,179,201,102]], ['hsl(120 120% 50%)', [0,255,0,255]],
            ['hsl(120 100% 120%)', [255,255,255,255]], ['hsla(240, 100%, 50%)', [0,0,255,255]],
            // refused forms
            ['rgb(50%, 128, 0)', null], ['rgb(1,2,3 / 0.5)', null], ['rgb(1 2, 3)', null], ['rgb(1, 2, 3,)', null], ['rgb(1 2)', null],
            ['rgb(1 2 3 4)', null], ['rgb (1,2,3)', null], ['rgb(1. 2 3)', null], ['rgb(1deg 2 3)', null], ['rgb(none 2 3)', null],
            ['rgb(calc(1) 2 3)', null], ['rgb(1 2 3', null], ['hsl(120, 100, 50)', null], ['hsl(120% 100% 50%)', null],
            ['hsl(120 100% 50% /)', null], ['hwb(120 0% 0%)', null],
        ] ;
        const results = table.map(([s]) => { const c = TSColor.fromString(s) ; return c === null ? null : [c.red, c.green, c.blue, c.alpha] ; }) ;
        t.expect0(results).is(table.map(([, r]) => r)) ;
        t.expect1(TSColor.fromString('rgb(0 255 255)')).strictis(TSColor.rgb('cyan')) ; // the permanent named color
    }) ;

    group.unary('TSColor.hsl() factory and the TSParser color type', async (t) => {
        const black = TSColor.rgb(0, 0, 0) ;
        t.expect0(TSColor.hsl(120, 100, 50)).strictis(TSColor.rgb('lime')) ;
        t.expect1(TSColor.hsl(377, 63, 41, 204).toString()).is('rgba(170,76,39,0.8)') ;
        t.expect2(TSColor.hsl(0, 100, -5)).strictis(black) ; // clamped lightness
        t.expect3([TSColor.hsl(NaN, 50, 50), TSColor.hsl(0, 50, 50, Infinity)].every(c => c === black)).true() ;
        t.expect4(TSColor.hsl(0, 100, 50, null).alpha).is(255) ;
        // round trip through the rounded hsl() output : within 5 for each channel (exact with unrounded HSL values)
        let maxDelta = 0 ;
        for (let v = 0 ; v < 0x1000000 ; v += 4099) {
            const c = TSColor.rgb(v >> 16, (v >> 8) & 0xff, v & 0xff) ;
            const [h, s, l] = c.hsl() ;
            const back = TSColor.hsl(h, s, l) ;
            maxDelta = Math.max(maxDelta, Math.abs(back.red - c.red), Math.abs(back.green - c.green), Math.abs(back.blue - c.blue)) ;
        }
        t.expect5(maxDelta).lte(5) ;
        const parser = TSParser.define({ _mandatory:true, c:'color' })! ;
        t.expect6(parser.interpret({ c:'rgb(255 0 0 / 50%)' }).c).strictis(TSColor.rgb(255, 0, 0, 128)) ;
        t.expect7(parser.validate({ c:' hsla(120, 100%, 50%, 1) ' })).true() ;
        t.expect8(parser.validate({ c:'hwb(120 0% 0%)' })).false() ;
    }) ;
}),

] ;
