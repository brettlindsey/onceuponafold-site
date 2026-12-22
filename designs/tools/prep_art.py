#!/usr/bin/env python3
"""Cuts the web-sized pictures, strips, pencil drawings and sounds the 8 designs use from the live app's own files.
    python3 designs/tools/prep_art.py <app repo checkout>
Only books that are on sale in 1.0.7 are used here; coming-soon pictures come from assets/chars."""
import os, sys, subprocess
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageFilter, ImageOps, ImageChops
APP = sys.argv[1]; CAT = APP + '/OnceUponAFold/Assets.xcassets/'
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets') + '/'
def src(name):
    d = CAT + name + '.imageset/'
    return d + [f for f in os.listdir(d) if f.lower().endswith(('png', 'jpg', 'jpeg', 'webp'))][0]
def rgba(name): return Image.open(src(name)).convert('RGBA')
def trim(im):
    b = im.getchannel('A').point(lambda a: 255 if a > 10 else 0).getbbox(); return im.crop(b) if b else im
def save(im, path, q=82): im.save(OUT + path + '.webp', 'WEBP', quality=q, method=4)
P = {
 'exp': 'burst cloud cottageMother houseStraw=cottage crayonBox crayons eraser fence flowerBlue flowerPink grassTuft hay houseBricks houseSticks motherPig pig pigBricks pigSleep pigSticks pine star strawBits sun tree tub wind wolf wolfPuff wolfSheepish wolfTired bubbles brickPile apple',
 'p_pigs': 'wolfInhale pigStrawHappy waterSplash pigsBird pigSticksWorried',
 'p_jack': 'jack jackClimb jackWave jackGasp jackHen jackMum jackMumPull beanstalk beanSprout beanLeaf cloudCastle cow giant giantHappy giantSleep giantTeacup goldenEgg hen henNest jackCottage daisy cloverTuft mushroom signpost sunWavy jackBird jackCloud puffCloud magicBeans appleTree beanMan',
 'p_goldilocks': 'goldilocks goldiEek goldiBed babyBear babyBearSad mamaBear papaBear bearCottage cabinDoor bowlBig bowlMid bowlSmall bowlEmpty chairBig chairMid chairSmall chairBroken doorNote moonSnooze goldiCloud goldiBird birch berryBush bluebell fern reviewStar ragRug sunHoney starSparkle porridgePot',
 'p_red': 'redHood grandmaSporty wolfInBed wolfInBedLick wolfNightie wolfNightieHappy wolfRed grannyCottage cookiePlate redCookie broom hollowOak poppy redBird redCloud sunRosy wildStrawberry teaTable',
 'p_gingerbread': 'gingerMan gingerSmile bakerGran bakerGranRun bakerGranIcing bakery cherryTree fox farmPig jerseyCow oldMan redBarn windmill windmillSails riverRock buttercup dandelion gingerCloud gingerBird sunCookie tallGrass foldRiver gingerTin',
 'p_goats': 'bigGoat midGoat midGoatTiptoe kidGoat goatBridge trollAwake trollEars trollGuard trollNap trollPaddle gooseBand frogChoir goatsAsleep moonCheese mountainBirch harebell thistleTop crunchGrass sunButter goatsCloud goatsBird turfHut riverSplash dreamGoat dreamSheep',
 'p_pea': 'castleGate castleFar candleStand princessWet princessYawn princeCoat princeGlad queenGrand queenPea queenPuff matsHoney matsMint matsPlum matsRose matsSky bedFrame bedLadder peaMuseum plainBed towerAwake towerTurned roseUrn topiaryBall quiltHeap featherBit stormCloud peaCloud rainWindow',
 'p_race': 'hareLaugh hareNap hareProud hareRun hareShock tortoiseWalk tortoiseWin tortoiseTiptoe tortoiseChew crowdHedgehogs crowdMice finishRibbon finishSnapped racerSnail raceTree oatGrass poppyRed raceClover raceBird raceCloud startRope pondReeds sunMedal raceDust raceHill',
 'p_neem': 'chandaMama kabir kabirCount kabirLift kabirWave kabirWhisper papaLap papaLapAwake papaSit papaCarry papaYawn starAwake starSleep starYawn starRise starCloudBed starHum starSmallest starTiny neemTree neemWindow neemHouseWindow neemCloud waterTank washingLine jasminePot mynaSleep paperKite plinkSpark cloudBed',
 'p_cupcake': 'henrietta henTrumpet henFluff henAsleep henhouse nestCupcake nestEgg oddPile rania raniaLift raniaShh teta tetaAmazed tetaHurry tetaTuck cousins rubberDuck stripySock tinyUmbrella lemonTree gardenGate grapeTrellis herbPots cupCloud sunLemon sparrow',
}
BIG = {'jackCottage','bearCottage','grannyCottage','houseStraw','houseBricks','houseSticks','cloudCastle','bakery','goatBridge','castleGate','papaLap','papaSit','giantHappy','giant','giantSleep','wolfInBed','wolfInBedLick','cherryTree','raceTree','cottageMother','neemTree','henhouse','wolfPuff','wolfInhale','wolf','gingerMan','gingerSmile','chandaMama','moonCheese','moonSnooze'}
def art(job):
    out, name = job
    im = trim(rgba(name)); m = 800 if out in BIG else 560
    if max(im.size) > m: im.thumbnail((m, m), Image.LANCZOS)
    save(im, 'art/' + out)
    return im.size
def strip(job):
    """A hill strip made to repeat for ever: the clean middle, then its mirror image."""
    out, name = job
    im = rgba(name); w, h = im.size; im = im.crop((int(w*.05), 0, int(w*.95), h))
    a = im.getchannel('A'); w, h = im.size
    solid = a.point(lambda v: 255 if v > 245 else 0).resize((w, h))
    rows = solid.resize((1, h), Image.BOX).tobytes()
    full = [i for i, v in enumerate(rows) if v >= 254]
    if full:  # longest run of rows that are solid all the way across
        best = cur = [full[0], full[0]]
        for i in full[1:]:
            cur = [cur[0], i] if i == cur[1] + 1 else [i, i]
            if cur[1]-cur[0] > best[1]-best[0]: best = cur
        bottom = best[1]
    else: bottom = a.getbbox()[3] - 4
    top = a.crop((0,0,w,bottom)).point(lambda v: 255 if v > 200 else 0).getbbox()[1]
    im = im.crop((0, max(0, top-2), w, bottom - 2 - (round((bottom-top)*.17) if name.startswith('exp') else 12)))
    a = im.getchannel('A'); keep = a.point(lambda v: 255 if v > 150 else 0).filter(ImageFilter.MinFilter(7)).filter(ImageFilter.MaxFilter(15))
    im.putalpha(ImageChops.multiply(a, keep))  # drops stray paint specks above the hills
    if out == 'cloudFloor': im = im.crop((0, round(im.height*.42), w, im.height))
    S = Image.new('RGBA', (w*2, im.height)); S.paste(im, (0, 0)); S.paste(ImageOps.mirror(im), (w, 0))
    save(S, 'bg/' + out, 80); return out, S.size
def flat(job):
    out, name, w = job
    im = Image.open(src(name)); im = im.convert('RGBA') if name.startswith(('nl_ribbon','nl_titleRibbon','nl_shelfPlank','nl_titleLantern')) else im.convert('RGB')
    if im.width > w: im = im.resize((w, round(im.height*w/im.width)), Image.LANCZOS)
    save(im, 'bg/' + out, 80); return out, im.size
def line(job):
    """A graphite drawing of a piece: the painting turned into pencil by dodging it against its own blurred negative."""
    out, name = job
    im = trim(rgba(name)); m = 800 if out in BIG else 600
    im.thumbnail((m, m), Image.LANCZOS)
    a = im.getchannel('A'); bg = Image.new('RGBA', im.size, 'white'); bg.alpha_composite(im); g = bg.convert('L')
    neg = ImageOps.invert(g).filter(ImageFilter.GaussianBlur(5))
    from PIL import ImageMath
    dodge = Image.frombytes('L', g.size, bytes(min(255, (x*255)//(256-y)) for x, y in zip(g.tobytes(), neg.tobytes())))
    tone = g.point(lambda v: 205 + int(v*50/255)); dodge = ImageChops.multiply(dodge.point(lambda v: int(max(0, 255-(255-v)*1.9))), tone)
    ink = Image.new('RGBA', im.size, (58, 56, 62, 0)); ink.putalpha(ImageChops.multiply(ImageOps.invert(dodge), a.point(lambda v: 255 if v > 128 else v)))
    save(ink, 'line/' + out, 80); return out
jobs = []
for pre, names in P.items():
    for n in names.split():
        o, _, s = n.partition('='); s = s or o
        full = f'{pre}_{s}' + ('' if pre == 'exp' else '_1')
        if not os.path.isdir(CAT + full + '.imageset'):
            alt = f'{pre}_{s}_2'; full = alt if os.path.isdir(CAT + alt + '.imageset') else None
        if full: jobs.append((o, full))
        else: print('missing', pre, s)
names = dict(jobs)
strips = [(o, n) for o, n in [('farHills','exp_farHills'),('hillBack','exp_hillBack'),('hillFront','exp_hillFront'),('farHillsNight','exp_farHillsNight'),('hillBackNight','exp_hillBackNight'),('hillFrontNight','exp_hillFrontNight'),
 ('fieldsBack','p_jack_fieldsBack_1'),('fieldsFront','p_jack_fieldsFront_1'),('fieldsFar','p_jack_fieldsFar_1'),('cloudFloor','p_jack_cloudFloor_1'),('woodsBack','p_goldilocks_woodsBack_1'),('woodsFar','p_goldilocks_woodsFar_1'),('woodsFront','p_goldilocks_woodsFront_1'),
 ('meadowFar','p_gingerbread_meadowFar_1'),('meadowBack','p_gingerbread_meadowBack_1'),('meadowFront','p_gingerbread_meadowFront_1'),('deepBack','p_red_deepBack_1'),('deepFar','p_red_deepFar_1'),('deepFront','p_red_deepFront_1'),
 ('fjellFar','p_goats_fjellFar_1'),('fjellBack','p_goats_fjellBack_1'),('fjellFront','p_goats_fjellFront_1'),('fjellFarNight','p_goats_fjellFarNight_1'),('fjellBackNight','p_goats_fjellBackNight_1'),('fjellFrontNight','p_goats_fjellFrontNight_1'),
 ('parkFar','p_pea_parkFar_1'),('parkBack','p_pea_parkBack_1'),('downsFar','p_race_downsFar_1'),('downsBack','p_race_downsBack_1'),('downsFront','p_race_downsFront_1'),('rooftops','p_neem_rooftopsFarNight_1'),('terrace','p_neem_terraceBackNight_1'),('townFar','p_cupcake_cupTownFar_1'),('gardenBack','p_cupcake_cupGardenBack_1'),('townFarNight','p_cupcake_cupTownFarNight_1')]]
flats = [('skyDay','exp_skyDay',1200),('skyDusk','exp_skyDusk',1200),('skyNight','exp_skyNight',1200),('skyHarvest','p_jack_skyHarvest_1',1024),('skyCloudland','p_jack_skyCloudland_1',1024),('skyMoonlit','p_jack_skyMoonlit_1',1024),('skySunrise','p_jack_skySunrise_1',1024),
 ('groundDay','exp_groundDay',1024),('groundNight','exp_groundNight',1024),('groundJack','p_jack_groundDay_1',1024),('groundRed','p_red_groundDay_1',1024),('groundGoats','p_goats_groundDay_1',1024),('groundGoatsNight','p_goats_groundNight_1',1024),('groundGinger','p_gingerbread_groundDay_1',1024),('groundRace','p_race_groundDay_1',1024),
 ('cabinWall','p_goldilocks_cabinWall_1',1024),('cabinFloor','p_goldilocks_cabinFloor_1',1024),('grannyWall','p_red_grannyWall_1',1024),('grannyFloor','p_red_grannyFloor_1',1024),('chamberWall','p_pea_chamberWall_1',1024),('chamberFloor','p_pea_chamberFloor_1',1024),('kitchenWall','p_gingerbread_kitchenWall_1',1024),
 ('roomWall','p_neem_neemRoomWallNight_1',1024),('roomFloor','p_neem_neemRoomFloorNight_1',1024),('terraceFloor','p_neem_terraceFloorNight_1',1024),('gingham','p_jack_farmTable_1',1024),('wall','nl_wall',1376),('wallNight','nl_wallNight',1024),('ribbon','nl_ribbon',1100),('titleRibbon','nl_titleRibbon',900),('plank','nl_shelfPlank',1200),('lantern','nl_titleLantern',320),('titleBook','nl_titleBookWide',1376),('titleBookNight','nl_titleBookWideNight',1376)]
lines = 'jack jackCottage cow jackMum beanstalk sunWavy jackCloud wolfInBed redHood goldilocks gingerSmile trollAwake kidGoat princessYawn tortoiseWalk hareProud kabir henrietta babyBear houseBricks pigBricks motherPig pig pigSticks wolf tree daisy grassTuft cottageMother cloud giantHappy fox bakerGran queenGrand mushroom'.split()
with ThreadPoolExecutor(4) as ex:
    r = [ex.map(art, jobs), ex.map(strip, strips), ex.map(flat, flats), ex.map(line, [(l, names[l]) for l in lines])]
    for i in r[1:3]:
        for x in i: print(x, end=' ')
    list(r[0]); list(r[3])
