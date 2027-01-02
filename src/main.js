import { phaseOf, hourOf, YEAR, dateText, yearDay, hourText, dayText, ageText } from './core/calendar.js?v=954';
import { fatOf, hasFatTile } from './world/reserves.js';
import { COUNT as clinched, clinchTick, gripBy, gripOn } from './world/clinch.js?v=954';
import { isKid } from './world/mutant-kid.js?v=954';
import { livesYears } from './core/year-change.js?v=954';
import { mettleOf, mettleText, isStar, settleOld } from './world/mettle.js?v=954';
import { bloodText } from './data/cerdoli.js';                      // primero: suma el cerdolí a las tablas que leen los demás
import { SNAKES, biterName, isSnake } from './data/snake-kinds.js?v=954';
import './data/diggers.js';
import './data/snakes.js';
import './data/otters.js?v=954';
import './data/moose.js?v=954';
import './data/lion.js?v=954';
import './data/unicorn.js?v=954';
import './data/gorilla.js?v=954';
import './data/coloso.js?v=954';
import './data/atomo.js?v=954';
import './data/sobek.js?v=954';
import './data/lobizon.js?v=954';
import './data/socavon.js?v=954';
import './data/encono.js?v=954';
import './data/raigon.js?v=954';
import './data/engendro.js?v=954';
import './data/aracne.js?v=954';
import './data/camazotz.js?v=954';
import './data/kraken.js?v=954';
import './data/bigfoot.js?v=954';
import { PET_NAMES } from './data/pets.js?v=954';
import { petSystem, petText } from './ai/pets.js?v=954';
import { petPersonText } from './ai/jobs/pet-jobs.js?v=954';
import { killText, carcassText } from './ai/larder.js';
import { critName } from './world/remains.js';
import { kinOf, lastOfLine, lineageSystem, openLineage } from './world/lineage.js?v=954';
import { buildKinTree } from './ui/kin-tree.js?v=954';
import { annalsOf, countSpecies, historySystem, noteDown, openHistory, takeAlert } from './world/history.js?v=954';
import { buildAnnals } from './ui/annals.js?v=954';
import { drawClouds } from './render/clouds.js?v=954';
import { setPanel, setStage, setChase, setStep, cardTap, forgetTip, firstLine, bar, stat, ico, tag, sec, res, tileOf } from './ui/card.js?v=954';
import { foodGroups, foodNote } from './ui/diet-groups.js?v=954';
import { trimIcon } from './ui/trim-icon.js?v=954';
import { cap, points, head, row, rows, split, chips, facts, pole, gene, ageBar, wantBars, planSteps, foodMenu, recallIcon, recalls, few, thingIcon, foodIcon, foodName } from './ui/card-bits.js?v=954';
import { alienTownSystem, domesOf, firstSights, GROW as ALIEN_GROW, orderText as alienOrder, alienLights, lampText, PARTS as MELTS, PLANTS as DOME_PLANTS, WATER_MAX, ripeIn } from './world/alien-folk.js?v=954';
import { RACES, isAlien, isDwarf, isElf, isOrc } from './data/races.js?v=954';
import { GROW as SPROUTS, HERBS, SPRING, growAt, orderText as elfOrder, elfLights, elfTownSystem, treeLives, wantsHands } from './world/elf-folk.js?v=954';
import { rewind, rewindSystem } from './world/rewind.js?v=954';
import { costOf as neaParts, neanderLights, neanderTownSystem } from './world/neander-folk.js?v=954';
import { chiefOf, costOf as orcParts, GROW as ORC_GROW, honor, orcLights, orcTownSystem, orderText as orcOrder, SMOKE_ROOM } from './world/orc-folk.js?v=954';
import { COST as STONES, dwarfLights, jobAt, GROW, orderText, dwarfTownSystem, FINE, leftIn, LOGS, LOG_MAX, openGrudges, PIECES, ripeCaps } from './world/dwarf-folk.js?v=954';
import { headSec, stageSec, loreSec, mindSec, followText } from './ui/race-card.js?v=954';
import { headOf, headTitle, loreOf } from './world/race-lore.js?v=954';
import { giveKit, kitSystem } from './world/arrival-kit.js?v=954';
import { FIRST as FIRST_WORK, FOOD as FIRST_FOOD, doneOf as firstDone, starting } from './world/race-start.js?v=954';
import { drawFlashes } from './render/alien-camp.js?v=954';
import { isleAt } from './world/ice-isle.js';
import { iceTown, iceTownSystem, driftSystem, castaways, iceKnowText, BLOCKS } from './world/ice-folk.js?v=954';
import { shipDefense } from './world/ship-defense.js?v=954';
import { whalingSystem, tripText, held as heldIn } from './world/whaling.js?v=954';
import { lampSystem, lampLit } from './world/lamps.js?v=954';
import { boatArt } from './render/yard.js?v=954';
import { cardIcon } from './ui/icons-card.js?v=954';
import { tornState, tornBy, lyingAt, isDry, idOf as tornId, tornSystem } from './world/torn.js';
import { treePic, tornPic, bushPic, plantPic, cavePic, markPic } from './ui/card-pics.js?v=954';
import { iconURL, iconCanvas } from './ui/icons.js?v=954';
import { landIcon, landCanvas } from './ui/icons-land.js?v=954';
import { altarPic, townIcon, troughPic } from './ui/icons-town.js?v=954';
import { ruinPic } from './render/ruins.js?v=954';
import { HULLS, hullName } from './world/envoy-boat.js?v=954';
import { umiakPic } from './render/ice-camp.js?v=954';
import { seaworthy, partsText, riderOf, PARTS } from './world/umiak.js?v=954';
import { lessonsText } from './ai/learning.js';
import { relationsText } from './ai/relations.js';
import { humanMindText } from './ai/human-mind.js';
import { critterEthText } from './ai/critter-ethology.js';
import { bodyText } from './ai/body.js';
import { bergAt, bergInfo, bergsOf, freezeSea, onIce } from './world/icebergs.js?v=954';
import { startPairs, startFew } from './world/start-count.js';
import { frozenTile } from './world/ice-sea.js';
import { isleTile } from './world/ice-isle.js';
import { iconHD, fitIcon } from './ui/icons-hd.js?v=954';
import { landOf, floatsIn } from './ui/card-scene.js?v=954';
import { readPixels } from './render/read-pixels.js?v=954';
import { boxOf } from './ui/menu-scenes.js?v=954';
import { lifeIcon } from './ui/icons-life.js?v=954';
import { illOf, inItsNest, kidPic, nestScene } from './render/portrait.js?v=954';
import { dreamSystem, dreamText } from './world/dreams.js';
import { merchantSystem } from './world/merchant.js';
import { goalSystem } from './world/goals.js';
import { heardRows, renownCard, renownSystem, titleName, titlesOf, TITLES } from './world/renown.js?v=954';
import { socialSystem, bondsText } from './world/social.js';
import { teachSystem, skillsText } from './world/skills.js';
import { hearthSystem } from './world/hearth.js';
import { dangerSystem } from './world/danger.js';
import { World } from './core/ecs.js';
import { weatherSystem, growMul } from './world/climate.js';
import { coldAt, coldFor, frostTile, freeze } from './world/frost.js';
import { MOLTS, whiten, coatColor, coatText } from './world/winter-coat.js';
import { drawWeather, drawStorm, drawNightLights, moonlight } from './render/weather.js';
import { drawPetals } from './render/petals.js?v=954';
import { drawBurnt, drawFires } from './render/fire.js?v=954';
import { fireSystem } from './world/fire.js';
import { burntStage, plantBurn, driedOut } from './world/cactus-fire.js?v=954';
import { clearRuinAt, nextTownId, reviveGhost, ruinSystem, ruinText } from './world/ruins.js?v=954';
import { clearCone, clearConeOfBeings, volcanoSystem, ashSystem, evacSystem, addVolcano, nearestVolcano, triggerEruption, lavaAt, CONE_R } from './world/volcano.js';
import { drawVolcanoes, drawCraters, coneAt } from './render/volcano.js?v=954';
import { drawLava } from './render/lava.js?v=954';
import { budding, clearSmall, putSmall, smallTile, smallRadius, whyNotSmall } from './world/nature-small.js?v=954';
import { clearNature, coalStranded, natureAt, putOre, putTree, whyNot } from './world/nature-tools.js?v=954';
import { initOres, ORE, ORE_NAME, ORE_ITEM, ORE_HITS } from './world/ores.js';
import { isSierra as canDig, quarryLeft, QUARRY_LOADS } from './world/quarry.js?v=954';
import { onRock, onCave } from './world/ground.js';
import { initCaves, caveAt } from './world/caves.js';
import { layCoal, mineSystem, mineUpkeep, mineCard, minersOf } from './world/coal-mine.js';
import { minePic } from './render/mine.js?v=954';
import { indoors, guestsOf } from './world/indoors.js';
import { tidyGround } from './world/spacing.js';
import { insectSystem, canFlower, initFlowers, initHives, initAnthills, plantFlowers, placeHive, placeAnthill, placeMound, releaseBugs, hiveAt, hiveText, hiveSeen, anthillAt, anthillText, HONEY_MAX, BEES_MAX, ANTS_MAX, KEPT_MAX, flowerText, bugInfo, bugCounts } from './world/insects.js';
import { animalLifeSystem, lifeText, social } from './world/animal-life.js';
import { humanNeedsSystem, wellSystem } from './world/human-needs.js';
import { commonsSystem } from './world/commons.js';
import { drawHerbs, herbSeen } from './render/herbs.js?v=954';
import { initHarvest, growCacti, harvestSystem, plantOf, fruitLevel } from './world/harvest.js';
import { eatersText, fungiText } from './ai/forage.js';
import { PLANTS, CROPS, GOODS, GOOD_NAMES, GOOD_ONE, GOOD_FOOD_LIST, FRUIT_SHAPES } from './data/harvest.js';
import { drawFlowers, flowerSeen } from './render/flowers.js?v=954';
import { drawHivesFar, drawBugs, bugNow } from './render/insects.js?v=954';
import { burrowAt } from './world/burrows.js';
import { warrenSystem, warrenText, burrowCard, homeFits, foundWarren } from './world/warren.js';
import { denText } from './world/fox-den.js';
import { caveBears } from './world/bear-cave.js';
import { bearDenSystem, bearDenText, bearDenCard, bearDenAct, bearDenAt } from './world/bear-den.js';
import { troopText } from './world/monkeys.js';
import { whaleText } from './world/whales.js';
import { orcaText } from './world/orcas.js';
import { shoalText, fishTally, tallyText, FISH_SP } from './world/pond-life.js';
import { frogEggs } from './world/frog-eggs.js';
import { NEST, guardsRoe } from './world/fish-ways.js';
import { duckText } from './world/critters.js';
import { HATCH as AXO_HATCH } from './world/axolotls.js?v=954';
import { critterSystem, critterInfo, caveBats, critterCounts, releaseCritters, releaseHunter, releaseFish, releasePiranhas, nearestLand } from './world/critters.js';
import { webNear, webInfo } from './world/spiders.js';
import { releaseBats, releaseSmall } from './world/release-more.js?v=954';
import { drawCritters, critterParts, drawCritterGlow } from './render/critters.js?v=954';
import { planktonMean } from './world/plankton.js';
import { drawAlgae } from './render/algae.js?v=954';
import { lilyAt, lilyPic } from './render/lilies.js?v=954';
import { lilyInfo } from './world/lilies.js';
import { brainWants, critterWants, feelings } from './ai/wants.js';
import { itchText } from './ai/mutant-itch.js?v=954';
import { thoughtE, thoughtP, thoughtC, planText, mapText, driftText } from './ai/inner.js';
import { vitalsSystem, vitalsOf } from './world/vitals.js';
import { bodyHeatSystem, heatTagOf, feelsHeat, degreesAt, heatCell, bugCell } from './world/body-heat.js?v=954';
import { CORAL_MEANS, coralSelf, coralTiles } from './world/corals.js?v=954';
import { HEAT_MEANS, coldBlooded, coldBloodSystem, freezing, heatTag, heatTile } from './world/cold-blood.js?v=954';
import { foodIn } from './ai/jobs/villager-jobs.js';
import { initLakes, lakeSystem, lakeAt, lakeState, fishCap, wateredLand } from './world/lakes.js';
import { tasksSystem, taskName } from './world/tasks.js';
import { planPens } from './world/ranch.js?v=954';
import { roundPens } from './world/pen-shape.js';
import { drawMind, drawCritterMind, drawMindPins, setWind } from './render/mind-overlay.js?v=954';
import { castawayDay } from './world/castaways.js';
import { nestsRot } from './ai/gorillas.js?v=954';
import { colosoSystem } from './ai/coloso.js?v=954';
import { atomoSystem } from './ai/atomo.js?v=954';
import { sobekSystem } from './ai/sobek.js?v=954';
import { lobizonSystem } from './ai/lobizon.js?v=954';
import { folkSystem, kinWord } from './ai/folk-kit.js?v=954';
import { aracneSystem } from './ai/aracne.js?v=954';
import { silkText } from './world/snares.js?v=954';
import { rootSystem, rootText } from './world/roots.js?v=954';
import './data/amasijo.js?v=954';
import { unicornSystem } from './ai/unicorn.js?v=954';
import { bigfootSystem } from './ai/bigfoot.js?v=954';
import { metBigfoot, visitOf, visitSystem } from './world/bigfoot-visit.js?v=954';
import { bigfootMindThought, bigfootLegend } from './world/bigfoot-sight.js?v=954';
import { fairyMindThought, fairyLegend } from './world/fairy-folk.js?v=954';
import { veiled } from './world/fairies.js?v=954';
import { dragonMindThought, dragonLegend } from './world/dragon-folk.js?v=954';
import { blameSystem } from './world/blame.js?v=954';
import { cannibalSystem } from './world/cannibal.js?v=954';
import { uniMindThought, uniLegend } from './world/unicorn-folk.js?v=954';
import { curseRows, curseSystem, curseThought, halfLife } from './world/unicorn-curse.js?v=954';
import { fairyLights } from './render/fairy-body.js?v=954';
import { revert, mutantNames } from './world/mutagen.js?v=954';
import { cureTox, mutagen, stained, toxRows, toxSystem } from './world/mutagen-sick.js?v=954';
import { feelingsSystem, feltText, critterFelt } from './world/feelings.js';
import { statesOf, stateURL } from './render/status-icons.js?v=954';
import { smellSystem, smellText, NOSE, noseWord } from './ai/smell.js';
import { drawScentLayer, drawWindBadge } from './render/scent-layer.js';
import { drawHeatLayer, drawHeatBadge } from './render/heat-layer.js?v=954';
import { windAt, windText } from './world/scent.js';
import { mindOfC, sightC, hearC, sensesOf, lifeStats, dozing } from './world/critter-mind.js';
import { aName, mindOf, traitWords, memorySummary, sightOf, hearRange, hunter } from './ai/mind.js';
import { TICKS_PER_DAY } from './core/time.js';
import { Pace, PACES, MAX_SPEED } from './core/pace.js?v=954';
import { startFrame, endFrame } from './core/budget.js?v=954';
import { startPoses, poseLoad } from './render/pose.js?v=954';
import { Slices, SliceClock, LAST } from './core/slices.js?v=954';
import { makeRng, hash } from './core/rng.js';
import { generateTerrain, classify, brush, RAD_PAINTED } from './world/terrain.js';
import { BIOMES, B, FIRST_LAND } from './world/biomes.js';
import { NORTHERN, bornAt, rateAt, livesText } from './world/habitat.js';
import { isTermite } from './world/savanna.js';
import { releaseSwarm } from './world/swarms.js';
import { releaseTermites } from './world/termites.js';
import { bedNear, bedNow, BED_DAYS } from './world/beds.js';
import { inEgg } from './world/hatching.js';
import { paleEggs, whyBad } from './world/egg-fate.js';
import { drawBedPick } from './render/hedgehog-body.js?v=954';
import { drawCrackPick } from './render/lizard-body.js?v=954';
import { lizardDot } from './render/critters.js?v=954';
import { hiveFolk, antFolk, termiteFolk, burrowFolk, bearFolk, caveFolk, nestFolk, nestsInTree, webFolk, clutchFolk, octoFolk, pileFolk, lairFolk, DIGGER, many } from './world/dwellers.js';
import { nestSeen, drawNestPick } from './render/nest-pick.js?v=954';
import { termiteLook } from './render/termites.js';
import { termiteFrame } from './render/plants.js?v=954';
import { plain } from './world/being.js';
import { Grid, BERRY_MAX } from './world/grid.js?v=954';
import { findPath } from './ai/pathfinding.js';
import { SPECIES } from './data/species.js';
import { spawnAnimal, displayName, lifeStage } from './entities/spawn.js';
import { reproductionSystem, hatchSystem } from './systems/reproduction.js';
import { GROUPS } from './data/species-groups.js?v=954';
import { FOODWEB, FISH_ID } from './data/foodweb.js';
import { foodWord, waterWord, restWord, sleepWord, windWord } from './ai/need-words.js';
import { needsSystem } from './systems/needs.js';
import { plagueRows } from './world/sick-ways.js';
import { ILLS, vitalitySystem, vitalText, vitalOf, vitalThought, hasBody, senescence } from './ai/vitality.js';
import { socialText, rankSystem } from './ai/herd.js';
import { kithText } from './ai/kith.js';
import { ownWayText } from './ai/own-way.js?v=954';
import { waysText } from './ai/lived.js?v=954';
import { customRows, customSystem } from './world/customs.js?v=954';
import { aimRows, aimSystem } from './world/aims.js?v=954';
import { newsRows, talkRows, tidingsSystem } from './world/tidings.js?v=954';
import { lifeRowsOf, lifeSystem } from './world/life.js?v=954';
import { movingSystem } from './ai/moving.js';
import { agingSystem } from './systems/aging.js';
import { LARVA, lifespanSystem, meanDays, organsOf, tollOf, tollRows } from './world/lifespan.js?v=954';
import { vegetationSystem, berrySystem } from './systems/vegetation.js';
import { foundVillage, assignHome } from './world/village.js';
import { clearDens, clearRoofs } from './world/clear-dens.js';
import { farmSystem, zoneFarm, fieldOwner, FARM, expandFarms, daysOf, inBloom, yieldOf, VISITS, GROW_DAYS, ROT_DAYS, cropHurt } from './world/farm.js';
import { treeSystem, plantTrees, treeAt, byHand, growStage, SAPLING_TICKS, ROT_TICKS } from './world/trees.js';
import { housingSystem, LEVELS } from './world/housing.js';
import { NAMES as PEOPLE, familySystem, childrenOf, nameOf } from './world/family.js';
import { ordersSystem } from './world/orders.js?v=954';
import { agreed, askTown, pleaStatus, pleaSystem, PLEAS } from './world/plea.js?v=954';
import { giveUpSystem, worksText } from './world/give-up.js?v=954';
import { councilSystem } from './world/together.js?v=954';
import { arrowSystem } from './world/bow.js?v=954';
import { armySystem, warriorWord } from './world/race-army.js?v=954';
import { raySystem } from './world/race-strike.js?v=954';
import { drawArrows } from './render/arrows.js?v=954';
import { bruiseSystem } from './world/brawl.js?v=954';
import { altarTitle, flock, LEVELS as ALTAR_LEVELS, nextStep, worshipPerson, worshipRows, worshipSystem } from './world/worship.js?v=954';
import { creedRows, deed, faithRows, faithSystem } from './world/faith.js?v=954';
import { askLife, riteSystem, spareLife } from './world/sacrifice.js?v=954';
import { askOffering, giftName, offeringSystem } from './world/offerings.js?v=954';
import { answerPrayer, fameOf, pleading, prayerSystem } from './world/prayers.js?v=954';
import { shopSystem } from './world/shops.js?v=954';
import { explain, TOPICS } from './world/explain.js?v=954';
import { offersFor, offerSystem, offerView, propose } from './world/proposals.js?v=954';
import { topicCard } from './ui/topic-card.js?v=954';
import { econRows, econSystem, ownRows } from './world/economy.js?v=954';
import { pantrySystem, wanted } from './world/pantry.js?v=954';
import { sackedSystem, sackedText } from './world/sack-homes.js?v=954';
import { crownArt, ideaText, polityRows, politySystem } from './world/polity.js?v=954';
import { societySystem, temperLabel } from './world/society.js?v=954';
import { revoltSystem, incite, wantsOut, loyaltyWord } from './world/revolt.js?v=954';
import { setRealms, freeStrangers, foundRealm, capitalsOf, isCapital, realmId, realmName, RANK, rankLabel, crownSystem, moveTo } from './world/realm.js?v=954';
import { ALL_TOWNS, renameTown, townName } from './world/town-names.js?v=954';
import { keepMill, workshopSystem, spoilSystem } from './world/workshops.js?v=954';
import { canPile, makePile, removePileAt } from './world/stockpile.js';
import { leftKeys } from './world/neander-rites.js?v=954';
import { leanLeft, leanSystem, leanName } from './world/lean-to.js?v=954';
import { leanPic } from './render/lean-to.js?v=954';
import { farewellSystem, tombText, titleOf, howText, relText } from './world/farewell.js';
import { diseaseSystem, healerSystem, sickLabel, DISEASES } from './world/disease.js';
import { stressSystem, stressText, BREAKS } from './world/stress.js';
import { initFish, fishSystem, boatSystem, rescueStranded, BOATS } from './world/fishing.js';
import { techSystem, isUnlocked, TECH } from './world/tech.js';
import { shieldLeft } from './world/shield.js';
import { potterySystem, silt, upgradeOf, houseLook } from './world/pottery.js';
import { smokeSystem } from './world/succor.js';
import { militarySystem, rankOf, attackOf, WEAPONS } from './world/military.js';
import { drawings, drawnAt, refreshCovered } from './world/drawn-room.js';
import { buildSystem, placePlan, planObstacle, demolish, KINDS, ITEM_NAMES, RESOURCES, bigKind, BUILD } from './world/build.js';
import { roadSystem, roadCounts } from './world/roads.js';
import { townSystem } from './world/town.js';
import { castleOf, isCastle } from './world/castle.js?v=954';
import { fits, fullness, liveLine } from './world/home-room.js?v=954';
import { streetSystem } from './world/townplan.js';
import { troubleSystem } from './world/den-trouble.js';
import { settlerSystem, leaveText } from './world/settlers.js?v=954';
import { refugeText } from './world/refuge.js?v=954';
import { artSum, lowName, markText, peopleIn } from './world/cave-art.js?v=954';
import { mixWord, tieText } from './world/neander-ties.js?v=954';
import { aloneText, joins } from './world/alone.js?v=954';
import { encroachSystem, startField } from './world/encroach.js?v=954';
import { putBoat, putIgloo, putLamp } from './world/ice-works.js?v=954';
import { askRace, growRace, hasOne, raceFits, raiseRace, sameSite, startAsked } from './world/race-works.js?v=954';
import { footprint, markedNear, placed, sizeText, workFits } from './world/footprint.js?v=954';
import { buildNow, lineFits, plowNow, raiseWorks } from './world/raise-works.js?v=954';
import { markHand } from './world/by-hand.js?v=954';
import { buildingAt, takeDown } from './world/take-down.js?v=954';
import { claimSystem, claimText, THE } from './world/claims.js?v=954';
import { needSystem, needText, settleWars } from './world/royal-needs.js?v=954';
import { drawMarksFar } from './render/landmarks.js?v=954';
import { bundle, count as amount } from './world/market.js';
import { tradeSystem } from './world/trade.js?v=954';
import { envoySystem } from './world/envoy.js?v=954';
import { godPeace, godWar, raceWarSystem } from './world/race-war.js?v=954';
import { rulerText } from './world/peoples.js?v=954';
import { ago, dealText, realmTies } from './world/ties.js?v=954';
import { dryingSystem, hungOn, stageOf, RACK_ROOM, DRY_OF } from './world/drying.js?v=954';
import { BRIDGE, CIVIC, LOADS, raceOf } from './data/race-town.js?v=954';
import { bridgeAt, bridgeSystem, doneOf, layBridge, spanThrough, spansOf } from './world/bridge.js?v=954';
import { watchName } from './world/watch.js?v=954';
import { bagRow, bagSheet, goodsCard, goodsGrid, placeFront, storeRow, houseMates, houseRow, houseSheet } from './ui/goods-card.js?v=954';
import { carriedBy, houseGoods, purse, realmGoods, wornBy } from './world/goods.js?v=954';
import { realmCard } from './ui/realm-card.js?v=954';
import { asksCard, jobsCard, townCard, townsCard } from './ui/town-card.js?v=954';
import { routesNow, travelers } from './world/routes.js?v=954';
import { drawRoutes, drawTravelers } from './render/trade-routes.js?v=954';
import { keeperIn, onCounter } from './world/stall.js?v=954';
import { lookoutAt } from './world/lookout.js?v=954';
import { allTowns, jobsOf, storeOfTown, tradeOf } from './world/census.js?v=954';
import { diplomacySystem, playerOrder } from './world/diplomacy.js';
import { chiefLine, chiefRows, chiefTitle } from './world/war-chief.js?v=954';
import { armyLine, captainOf, armyRows, disciplineSystem } from './world/discipline.js?v=954';
import { foundRivals, allVillages, scoped, territorySystem, territoryRadius, paintFactions, FACTIONS, factionOf, villageById } from './world/kingdoms.js';
import { ranchSystem, penOf, pensOf } from './world/ranch.js?v=954';
import { CAP as TROUGH_CAP, planTroughs, troughAt } from './world/troughs.js?v=954';
import { stepOf } from './render/troughs.js?v=954';
import { countOf, put } from './entities/inventory.js';
import { aiSystem } from './systems/ai.js';
import { fightGrid } from './ai/fight.js';
import { otterHomes } from './world/otter-swim.js?v=954';
import { movementSystem } from './systems/movement.js';
import { keepApart } from './world/bodies-apart.js';
import { offFire } from './world/off-fire.js';
import { dietText, dietOf, idOf } from './ai/diet.js';
import { socialTick, humanTasteText } from './ai/social.js';
import { favMeat } from './ai/diet.js';
import { RAW_MEATS } from './data/meats.js';
import { mainMeat } from './entities/meat.js';
import { refuses } from './world/market.js';
import { overboard } from './world/shark-boat.js?v=954';
import { fordStep } from './world/ford.js';
import { terrainChanged, ecsSwim } from './world/flood.js';
import { giveHand, onItsFeet } from './world/turtle-hand.js?v=954';
import { ecsOut, landedOn } from './world/anywhere.js';
import { grabbable, lift, carry, letGo, airTick, strike, toggleRain } from './world/powers.js?v=954';
import { newTornado, tornadoTick } from './world/tornado.js';
import { tipBalance, balanceTick, balancing, endBalance } from './world/balance.js';
import { safePlaceSystem } from './world/safe-place.js?v=954';
import { drop, bombsTick } from './world/bombs.js?v=954';
import { drawWasteLife } from './render/waste-life.js?v=954';
import { wasteLife, WILD_NAME } from './world/waste-life.js?v=954';
import { radText } from './world/mutants.js?v=954';
import { markOf, marked } from './render/marks.js?v=954';
import { radiationSystem, witherPainted, exodus } from './world/radiation.js?v=954';
import { pour, poursTick } from './world/elements.js?v=954';
import { toggleSun } from './world/sun.js?v=954';
import { drawSun } from './render/sun.js?v=954';
import { startWave } from './world/wave.js';
import { waveTick } from './world/wave-hits.js';
import { waveMinds, waveThought } from './world/wave-mind.js';
import { changing, tadFood, tadStage } from './world/tadpoles.js';
import { callShip, shipAt, shipGone, shipHit, shipInfo, shipTick } from './world/mothership.js?v=954';
import { jump } from './world/ship-crew.js?v=954';
import { WRECK_DAYS, rot as rotWrecks, wreckAge, wreckAt } from './world/ship-harm.js?v=954';
import { shipThought } from './world/mothership-mind.js?v=954';
import { drawShips, shipLights, shipPic, wreckPic } from './render/mothership.js?v=954';
import { drawWave } from './render/wave.js';
import { startQuake, quakeTick, strength } from './world/quake.js?v=954';
import { canHear, ideasFor, voiceStatus, voiceText, voiceThought, whisper, whisperSystem } from './world/whisper.js?v=954';
import { calmOf, illLook, madOf } from './world/mad.js';
import { drawWhispers } from './render/whisper.js?v=954';
import { cureIll, plagueSystem, sicken, pestProof } from './world/plague.js';
import { woundOf } from './world/bite-wound.js';
import { cureZ, immunize, zombieB, zombieRows, zombieSystem, zombify } from './world/zombie.js';
import { deadAt, revive } from './world/revive.js';
import { backOf, risenRows, risenSystem, risenThought } from './world/risen.js';
import { bless, luckOf, luckRows, luckSystem, luckThought } from './world/bless.js';
import { drawPours, drawWetGround, tremor } from './render/pours.js?v=954';
import { drawFalling, drawBlasts, drawGlow, quake } from './render/blasts.js?v=954';
import { drawTornadoes, drawBolt, drawHand, drawBalance } from './render/powers.js?v=954';
import { bareRock } from './world/bare-rock.js';
import { spaceBushes } from './world/plant-room.js';
import { spaceFlowers } from './world/flower-room.js';
import { noOverlap, overlaps } from './world/no-overlap.js';
import { clearHoles } from './world/jungle-birds.js';
import { sowSunflowers } from './world/sunflowers.js';
import { deathSystem } from './systems/death.js?v=954';
import { BANDS as SIDES, KIT, startArena, arenaParts, arenaTerrain, clearField, fighterOf } from './world/arena.js?v=954';
import * as arenaGod from './world/arena-god.js?v=954';
import { buildArenaHud, fighterCard, unitName } from './ui/arena-hud.js?v=954';
import { drawSides, drawNames, namesNow } from './render/arena.js?v=954';
import { TILE } from './render/terrain-render.js?v=954';
import { farTrees, farTodo, bushSum } from './render/plants-far.js?v=954';
import { pointed, tellOwner, COVER } from './render/pointed.js?v=954';
import { drawEntities, entityParts, bodyNow, drawParticles, drawBeams, setPicked } from './render/entity-render.js?v=954';
import { drawOres } from './render/ores.js?v=954';
import { raiseHeights, offWalls } from './world/height.js';
import { onFoot } from './world/solid.js';
import { groundView, syncGround, syncFields, syncDigs, digOf, rockSprite, groundCanvas, snowCanvas } from './render/ground.js?v=954';
import { drawNests } from './render/nests.js?v=954';
import { drawDigPick, rockPatch, fieldPatch } from './render/diggings.js?v=954';
import { drawOctoDens } from './render/octopus-body.js?v=954';
import { syncWater, drawWaterBody, drawWaterMotion, drawOpenWater, waterBody } from './render/water.js?v=954';
import { drawGrass } from './render/grass.js?v=954';
import { beam, burst, floatText } from './core/fx.js';
import { HD_Z } from './render/hd.js';
import { humanFrame } from './render/rig-human.js?v=954';
import { dressed } from './render/realm-cloth.js?v=954';
import { beastFrame, restPose } from './render/beasts.js?v=954';
import { Camera } from './render/camera.js';
import { Follow } from './render/follow.js?v=954';
import { Shaders } from './render/shaders.js?v=954';
import { GpuPainter } from './render/gpu.js?v=954';
import { Relay, Eye } from './render/relay.js?v=954';
import { glided, worldTime } from './render/from-above.js?v=954';
import { drawBrush } from './ui/brush-preview.js?v=954';
import { TOOLS, art as toolArt, buildPanel, sized } from './ui/tools.js?v=954';   // con versión: GitHub Pages guarda los módulos 10 min y mezclaba el tools.js viejo con la página nueva
import { serialize, deserialize, toText } from './core/save.js?v=954';
import * as worlds from './core/worlds.js?v=954';
import { NAME, renamePerson, ownNames } from './world/own-name.js?v=954';
import { settings, setSetting } from './core/settings.js?v=954';
import { buildMeter } from './ui/meter.js?v=954';
import { setLang, tr, properNames, givenNames } from './core/lang.js?v=954';
import { createSound } from './audio/life.js?v=954';
import { buildMenu } from './ui/menu.js?v=954';
import { check as checkFeats } from './world/feats.js?v=954';
import * as feats from './core/achievements.js?v=954';
import { boltAim, boltFell, deedsTick, dropped as deedDone, forget as forgetDeeds, founded as deedFounded, lifted, shaped, strokeStart } from './world/deeds.js?v=954';
import { medal } from './ui/medals.js?v=954';

// Versión del juego (se ve en el menú principal): sirve para saber si el navegador cargó lo último.
export const VERSION = 954;
const $ = id => document.getElementById(id);
const stage = $('stage'), cv = $('cv'), ctx2d = cv.getContext('2d');
const glCv = $('gl'), topCv = $('top2d'), topCtx = topCv.getContext('2d'); let topV = -1, topIdle = 0;   // shaders, y encima lo que se lee siempre igual (carteles)

// Estado del juego. La simulación (world, grid, clock) no toca el canvas.
const params = { seed: 2026, sea: 0.45, shape: 0.25, size: 1, start: 'god', fauna: 1, lifeless: false, arena: null, id: null, name: '' };   // arena: los bandos, si es una pelea (world/arena.js); id y name: qué mundo guardado es; lifeless: el mundo sin vida (world/lifeless.js)
const clock = new SliceClock();
let treeLayer = null;                                    // los árboles vistos de lejos (render/plants-far.js)
const cam = new Camera(), chase = new Follow();
const sound = createSound(TILE);                                         // música, ambiente y voces (src/audio)
let map = null, world = null, grid = null, rng = null, stats = null, village = null, villagers = 0, popByVillage = [];
let buildFor = {};                                                     // raza ('' es la gente) → { id, picked }: para qué pueblo se construye (townToBuild)
let treesDrawn = -1, bushesDrawn = 0, treesAt = -1e9;
let maxRes = 2;                                                         // píxeles de dibujo por píxel de la página, como mucho (baja sola si el juego anda lento)
let heightsDue = false, heightsAt = -1e9;
let tool = TOOLS[0], terrainDirty = false, dryAt = 0, dpr = 1, selected = null, thing = null, brushSize = 1;
const brushSizes = new Map();    // tamaño elegido para cada herramienta en esta partida
let nextBrush = null;           // el punto también se puede tocar antes de elegir en Terreno

// ---- mundo ----
function regenerate() {
  slices.drop(); dropPaint(); forgetDeeds();
  treesDrawn = -1;
  if (params.arena) classify(map = arenaTerrain({ ...params, place: params.arena.place }), params.sea); else map = generateTerrain(params);
  world = new World(); grid = new Grid(map); grid.lifeless = !!params.lifeless; grid.fauna = params.fauna ?? 1; initFish(grid); initOres(grid); for (const v of grid.volcanoes) clearCone(grid, v.x, v.y); initCaves(grid); tidyGround(grid, world); plantTrees(grid, false); spaceBushes(grid); raiseHeights(grid, params.sea); layCoal(grid); syncGround(map, params.sea, grid); initFlowers(grid); bareRock(grid); initHarvest(grid, true); spaceFlowers(grid, canFlower); sowSunflowers(grid); if (grid.lifeless) { grid.hives = []; grid.anthills = []; } else { initHives(grid); initAnthills(grid); } rng = makeRng(params.seed * 7919 + 1);
  stats = { deaths: {}, births: {}, history: [] }; selected = null; buildFor = {};
  village = params.start === 'god' ? null : foundVillage(world, grid, rng, params.start !== 'village');   // modo Dios: nadie, hasta que invoques
  if (village) { foundRivals(world, grid, rng, village, 2); for (const v of allVillages(village)) v.faction = { ...factionOf(v), name: townName(grid, village, null, v.center) }; territorySystem(grid, village, 0, true); paintFactions(world, village); }
  if (village) clearRoofs(grid, world);                              // los primeros campos no pisan casas ni hogueras
  noOverlap(grid, world);                                             // y nada encimado con nada (no-overlap.js)
  seenLog = null; openHistory(stats, world, grid, village, clock.tick); openLineage(stats, world, village, clock.tick);
  tools?.refresh(); tools?.hideCats(params.arena ? ['build', 'life', 'civ', 'terrain'] : []);
  if (params.arena) { clearField(grid, params.arena.place); startArena(world, grid, rng, params.arena, clock.tick); }
  if (grid.lifeless) params.moose = params.lion = params.gorilla = 1; else populate();
  offWalls(grid, world, (grid.critters ?? []).filter(onFoot));
  firstStep(); showStats(); fitView();
}
// Los animales chicos, los peces, los corales y los témpanos nacen en el primer paso del mundo. Se da acá, detrás de «Preparando el mundo»: si no, el
// primer cuadro sale sin ellos ni la isla de hielo, y aparecen de golpe después.
function firstStep() { if (grid.critterState || grid.arena) return; clock.step(); simming = true; simulate(); simming = false; }
function welcome() {
  if (params.lifeless) setTimeout(() => toast('Un mundo sin vida: solo terreno, agua y plantas. En Vida elegís a quién soltar, y nadie más llega por su cuenta', 7000), 600);
  else if (params.start === 'god') setTimeout(() => toast(`Un mundo salvaje, sin humanos. En Vida → Aldeano, ${matchMedia('(pointer:coarse)').matches ? 'tocá' : 'hacé clic en'} el mapa para crear al primero`, 7000), 600);
  else if (params.start !== 'village') setTimeout(() => toast('Desde cero: una pareja y un campamento. Trazá chozas y una granja; solo nacen hijos si sobra una cama, y en Vida → Aldeano sumás gente', 7000), 600);
}
// Manadas de vacas en praderas y sabanas; pocas manadas de lobos en bosques y colinas.
// Cada manada empieza donde puede llegar caminando a agua dulce (no en una isla sin agua).
function populate() {
  const wet = wateredLand(grid);
  const spot = id => bornAt(grid, rng, id, wet && (i => wet[i])) ?? grid.randomTile(rng);   // adentro del bioma de su especie (world/habitat.js)
  const snowy = map.bio.reduce((n, b, i) => n + (b === B.frost && !isleTile(map, i)), 0) > 250;
  // Los del norte: la primera manada nace en la tierra nevada (si hay bastante) y las demás, afuera.
  const spotN = (id, k) => (snowy && NORTHERN.has(id) ? bornAt(grid, rng, id, i => (!wet || wet[i]) && (map.bio[i] === B.frost) === (k === 0) && !isleTile(map, i)) : null) ?? spot(id);
  const herd = (id, pairs) => {                                     // manadas de dos parejas; si sobra una, va aparte
    for (let k = 0; k * 2 < pairs; k++) {
      const c = spotN(id, k);
      if (!c) return;
      for (let i = 0, n = Math.min(4, pairs * 2 - k * 4); i < n; i++) {
        let t = c;
        for (let q = 0; q < 8; q++) { const s = grid.nearbyTile(rng, c[0], c[1], 3); if (s && rateAt(grid, id, s[0], s[1]) === rateAt(grid, id, c[0], c[1])) { t = s; break; } }
        if (!findPath(grid, c[0], c[1], t[0], t[1], { maxNodes: 200 })) t = c;   // misma orilla que la manada
        spawnAnimal(world, rng, id, t[0], t[1], { ageFrac: 0.18 + rng() * 0.45, sex: i % 2 ? 'F' : 'M' });   // parejas: macho y hembra
      }
    }
  };
  // Con cuántos empieza cada uno sale del tamaño de la isla y de «Animales al empezar» (world/start-count.js). Los cazadores, 2 parejas; los grandes
  // que pastan, pocos, porque viven mucho y son los que más se ven; las presas chicas, las mismas aunque la isla sea chica, porque de ellas comen casi todos
  // los cazadores (con 3 parejas de conejos y 5 de ratones casi no quedaba ninguno al día 16).
  const PAIRS = { cow: 3, sheep: [3, 3], chicken: [5, 5], rabbit: [5, 5], wolf: 0, fox: 0, bear: 0, deer: 3, goat: 3, boar: 3, pig: [4, 3], mouse: [9, 9] };   // en una isla mediana y, si es otra cosa que 2, el piso
  for (const [id, n] of Object.entries(PAIRS)) herd(id, n ? startPairs(grid, ...[n].flat()) : 2);
  oldWarrens();
  elephants(spot); meerkats(spot); ratels(spot); aardvarks(spot); snakes(spot); otters(); mooses(); params.moose = 1; lions(); params.lion = 1; gorillas(); params.gorilla = 1;
  for (const e of world.query('Species', 'Health', 'Brain')) {
    const id = world.get(e, 'Species').id; if (!NORTHERN.has(id) || !coldFor(world, grid, e)) continue;
    world.get(e, 'Brain').likes = B.frost; if (MOLTS.has(id)) whiten(world, e);   // los que ya vivían en la nieve: son de ahí, y los que mudan, blancos
  }
}
// Los conejos ya vivían acá: cada pareja empieza con su madriguera cavada, cerca de la otra. Los de verdad heredan cuevas de muchas generaciones;
// sin ninguna, tardaban días en cavar y en ese tiempo se los comían casi a todos.
function oldWarrens() {
  let den = null, mates = 0;
  for (const e of world.query('Species', 'Brain', 'Position')) {
    if (world.get(e, 'Species').id !== 'rabbit') continue;
    const p = world.get(e, 'Position'), b = world.get(e, 'Brain'), x = Math.floor(p.x), y = Math.floor(p.y);
    if (!den || mates === 2 || Math.hypot(den.x - x, den.y - y) > 9) {
      den = null; mates = 0;
      for (let k = 0; k < 40 && !den; k++) { const t = grid.nearbyTile(rng, x, y, 5); if (t && homeFits(grid, t[0], t[1], 'rabbit') && findPath(grid, x, y, t[0], t[1], { maxNodes: 200 })) den = foundWarren(grid, 'rabbit', t[0], t[1], clock.tick); }
      if (!den) continue;
      den.owner = e;
    }
    b.warren = den.id; b.home = [den.x, den.y]; mates++;
  }
}
// Una familia de elefantes: la más vieja, otras dos hembras y dos crías (una, en una isla chica); y un macho grande aparte.
function elephants(spot) {
  const few = startFew(grid, 6) < 6;                                  // en una isla chica, una cría menos
  const c = spot('elephant'); if (!c) return;
  const near = r => { for (let q = 0; q < 10; q++) { const s = grid.nearbyTile(rng, c[0], c[1], r); if (s && findPath(grid, c[0], c[1], s[0], s[1], { maxNodes: 300 })) return s; } return c; };
  const add = (r, sex, ageFrac, mother = null) => { const [x, y] = near(r), e = spawnAnimal(world, rng, 'elephant', x, y, { sex, ageFrac }); if (mother != null) world.get(e, 'Family').mother = mother; return e; };
  const old = add(1, 'F', 0.58 + rng() * 0.12), a = add(3, 'F', 0.3 + rng() * 0.1, old), b = add(3, 'F', 0.17 + rng() * 0.08, old);
  if (!few) add(3, rng() < 0.5 ? 'F' : 'M', 0.03 + rng() * 0.02, a);
  add(3, rng() < 0.5 ? 'F' : 'M', 0.05 + rng() * 0.03, rng() < 0.5 ? b : old);
  add(9, 'M', 0.32 + rng() * 0.15);
}
// Dos grupos de suricatas, cada uno por su lado (si hubiera uno solo serían todos parientes y no habría con quién criar). El segundo es más chico.
function meerkats(spot) { const few = startFew(grid, 10) < 10, a = meerkatClan(spot, null, few ? 2 : 3, 1); if (a) meerkatClan(spot, a, 1, few ? 0 : 1); }
// Un grupo con su madriguera ya cavada: la hembra que manda, un macho que vino de afuera, los hijos grandes que ayudan y dos crías.
function meerkatClan(spot, far, helpers, pups) {
  let site = null;
  for (let q = 0; q < (far ? 60 : 14) && !site; q++) { const c = spot('meerkat'); if (!c) return; if (far && Math.hypot(c[0] - far[0], c[1] - far[1]) < (q < 40 ? 26 : 16)) continue; for (let k = 0; k < 20 && !site; k++) { const t = grid.nearbyTile(rng, c[0], c[1], 6); if (t && homeFits(grid, t[0], t[1])) site = t; } }
  if (!site) return;
  const den = foundWarren(grid, 'meerkat', site[0], site[1], clock.tick);
  const add = (sex, ageFrac, mother = null, father = null) => {
    let t = site; for (let q = 0; q < 8; q++) { const s = grid.nearbyTile(rng, site[0], site[1], 2); if (s && findPath(grid, site[0], site[1], s[0], s[1], { maxNodes: 80 })) { t = s; break; } }
    const e = spawnAnimal(world, rng, 'meerkat', t[0], t[1], { sex, ageFrac }); world.get(e, 'Brain').warren = den.id; world.get(e, 'Brain').home = site;
    if (mother != null) Object.assign(world.get(e, 'Family'), { mother, father }); return e;
  };
  const mom = add('F', 0.36 + rng() * 0.08), dad = add('M', 0.34 + rng() * 0.08); den.owner = mom;
  for (let k = 0; k < helpers; k++) add(k % 2 ? 'F' : 'M', 0.14 + rng() * 0.12, mom, dad);
  for (let k = 0; k < pups; k++) add(rng() < 0.5 ? 'F' : 'M', 0.035 + rng() * 0.02, mom, dad);
  return site;
}
// Los tejones de la miel, sueltos y lejos uno de otro.
function ratels(spot) {
  const at = [];
  for (let k = 0; k < 40 && at.length < 3; k++) { const c = spot('ratel'); if (!c) return; if (at.every(a => Math.hypot(a[0] - c[0], a[1] - c[1]) > 9)) { at.push(c); spawnAnimal(world, rng, 'ratel', c[0], c[1], { sex: at.length % 2 ? 'F' : 'M', ageFrac: 0.2 + rng() * 0.35 }); } }
}
// Los cerdos hormigueros: dos parejas, cada uno por su lado.
// Las serpientes: dos parejas de cada una, repartidas adentro de su bioma. Si la isla no lo tiene, esa no aparece.
function snakes(spot) {
  for (const id of SNAKES) {
    const at = [];
    for (let k = 0; k < 60 && at.length < 4; k++) {
      const c = spot(id); if (!c || rateAt(grid, id, c[0], c[1]) !== 'home') break;
      if (at.every(a => Math.hypot(a[0] - c[0], a[1] - c[1]) > (k < 40 ? 6 : 2))) { at.push(c); spawnAnimal(world, rng, id, c[0], c[1], { sex: at.length % 2 ? 'F' : 'M', ageFrac: 0.18 + rng() * 0.4 }); }
    }
  }
}
// Los alces: dos machos y dos hembras (una con su cría), cada uno por su lado, en la tierra nevada. Si la isla no tiene nieve, no aparecen.
// Una manada de leones: dos machos que vinieron de afuera, tres leonas y dos crías (en una isla chica, dos leonas y una cría). Solo si la isla tiene sabana.
function lions() {
  if (!map.bio.includes(B.savanna)) return 0;
  const c = bornAt(grid, rng, 'lion', i => map.bio[i] === B.savanna && !isleTile(map, i)); if (!c) return 0;
  const few = startFew(grid, 7, 5) < 7, near = r => { for (let q = 0; q < 10; q++) { const s = grid.nearbyTile(rng, c[0], c[1], r); if (s && findPath(grid, c[0], c[1], s[0], s[1], { maxNodes: 300 })) return s; } return c; };
  const pride = clock.tick * 1000 + 1, add = (r, sex, ageFrac, mother = null) => { const [x, y] = near(r), e = spawnAnimal(world, rng, 'lion', x, y, { sex, ageFrac }); if (mother != null) world.get(e, 'Family').mother = mother; (world.get(e, 'Brain').eth ??= {}).pride = pride; return e; };
  const a = add(2, 'F', 0.4 + rng() * 0.1), b = add(3, 'F', 0.3 + rng() * 0.1); if (!few) add(3, 'F', 0.26 + rng() * 0.08);
  add(4, 'M', 0.36 + rng() * 0.1); add(5, 'M', 0.3 + rng() * 0.08);
  add(2, 'F', 0.09 + rng() * 0.03, a); if (!few) add(2, 'M', 0.07 + rng() * 0.03, b);
  return few ? 5 : 7;
}
// Una familia de gorilas: el lomo plateado, tres hembras y dos crías (en una isla chica, dos y una); y aparte, un macho que anda solo y otra hembra. Solo si la isla tiene selva.
function gorillas() {
  if (!map.bio.includes(B.jungle)) return 0;
  const home = far => { for (let q = 0; q < 30; q++) { const c = bornAt(grid, rng, 'gorilla', i => map.bio[i] === B.jungle && !isleTile(map, i)); if (!c || !far || Math.hypot(c[0] - far[0], c[1] - far[1]) > (q < 20 ? 16 : 9)) return c; } return null; };
  const c = home(); if (!c) return 0;
  const add = (s, r, sex, ageFrac, pride = null, mother = null) => {
    let t = s; for (let q = 0; q < 10; q++) { const n = grid.nearbyTile(rng, s[0], s[1], r); if (n && findPath(grid, s[0], s[1], n[0], n[1], { maxNodes: 300 })) { t = n; break; } }
    const e = spawnAnimal(world, rng, 'gorilla', t[0], t[1], { sex, ageFrac }); if (mother != null) world.get(e, 'Family').mother = mother; if (pride != null) (world.get(e, 'Brain').eth ??= {}).pride = pride; return e;
  };
  const id = clock.tick * 1000 + 7; add(c, 1, 'M', 0.42 + rng() * 0.1, id);
  const a = add(c, 3, 'F', 0.34 + rng() * 0.08, id), b = add(c, 3, 'F', 0.26 + rng() * 0.08, id), few = startFew(grid, 8, 6) < 8; if (!few) add(c, 3, 'F', 0.18 + rng() * 0.05, id);
  add(c, 1, rng() < 0.5 ? 'F' : 'M', 0.015 + rng() * 0.012, id, a); if (!few) add(c, 2, rng() < 0.5 ? 'F' : 'M', 0.075 + rng() * 0.03, id, b);
  const d = home(c); if (d) { add(d, 1, 'M', 0.22 + rng() * 0.08); add(d, 4, 'F', 0.17 + rng() * 0.05); }
  return few ? 6 : 8;
}
function mooses() {
  if (!map.bio.includes(B.frost)) return 0;
  const at = [];
  for (let k = 0; k < 80 && at.length < 4; k++) {
    const c = bornAt(grid, rng, 'moose', i => map.bio[i] === B.frost && !isleTile(map, i)); if (!c) break;
    if (!at.every(a => Math.hypot(a[0] - c[0], a[1] - c[1]) > (k < 50 ? 11 : 4))) continue;
    at.push(c); const f = at.length % 2, e = spawnAnimal(world, rng, 'moose', c[0], c[1], { sex: f ? 'F' : 'M', ageFrac: 0.25 + rng() * 0.3 });
    if (at.length === 1) { const s = grid.nearbyTile(rng, c[0], c[1], 1) ?? c, k = spawnAnimal(world, rng, 'moose', s[0], s[1], { sex: rng() < 0.5 ? 'F' : 'M', ageFrac: 0.05 + rng() * 0.03 }); world.get(k, 'Family').mother = e; }
  }
  return at.length;
}
// Partidas de antes de la v407: el oso y el ciervo que se habían criado en la nieve dejan de tenerla por casa (se van solos al bosque), y llegan los alces.
function snowChange() {
  for (const e of world.query('Species', 'Brain')) if (['bear', 'deer'].includes(world.get(e, 'Species').id) && world.get(e, 'Brain').likes === B.frost) world.get(e, 'Brain').likes = null;
  mooses(); params.moose = 1;
}
// Las nutrias: dos parejas, cada una en una laguna distinta que tenga peces. Al mar van solo si no hay lagunas para las dos.
function otters() {
  const used = [], all = otterHomes(grid);
  for (const sea of [false, true]) {
    const homes = all.filter(h => !!grid.lakes[h.lake].sea === sea);
    for (let k = 0; k < homes.length && used.length < 2; k++) {
      const h = homes[Math.floor(rng() ** 2 * homes.length)]; if (used.some(u => (!sea && u.lake === h.lake) || Math.hypot(u.x - h.x, u.y - h.y) < 24)) continue;
      used.push(h); for (const sex of ['F', 'M']) { const q = homes.find(o => o.lake === h.lake && Math.hypot(o.x - h.x, o.y - h.y) < 9 && (sex === 'F' ? o === h : o !== h && Math.hypot(o.x - h.x, o.y - h.y) > 2)) ?? h; spawnAnimal(world, rng, 'otter', q.x, q.y, { sex, ageFrac: 0.2 + rng() * 0.25 }); }
    }
  }
}
function aardvarks(spot) {
  const at = [];
  for (let k = 0; k < 60 && at.length < 4; k++) { const c = spot('aardvark'); if (!c) return; if (at.every(a => Math.hypot(a[0] - c[0], a[1] - c[1]) > (k < 40 ? 7 : 3))) { at.push(c); spawnAnimal(world, rng, 'aardvark', c[0], c[1], { sex: at.length % 2 ? 'F' : 'M', ageFrac: 0.2 + rng() * 0.3 }); } }
}
// La cantidad de fauna es con cuántos animales empieza la isla (no hay topes: después los frena lo que viven). Si el
// jugador la baja en plena partida, se va de la isla la parte que sobra (primero los más viejos; siempre quedan 2
// parejas). Si la sube, no aparece ninguno de la nada: crían solos, si encuentran comida.
const WILD = new Set(['lion', 'gorilla', 'coloso', 'atomo', 'sobek', 'aracne', 'lobizon', 'engendro', 'socavon', 'encono', 'raigon', 'amasijo', 'bigfoot', 'cow', 'sheep', 'chicken', 'rabbit', 'wolf', 'fox', 'bear', 'deer', 'moose', 'unicorn', 'goat', 'boar', 'pig', 'cerdoli', 'elephant', 'meerkat', 'ratel', 'aardvark', 'otter', 'mouse', ...SNAKES]);
function trimFauna(prev) {
  const share = 1 - (params.fauna ?? 1) / (prev || 1);
  if (!(share > 0)) { toast('Más fauna: la próxima isla empieza con más animales; en esta crían solos si encuentran comida', 3500); return; }
  const by = {};
  for (const e of world.query('Species', 'Health')) { const id = world.get(e, 'Species').id; if (WILD.has(id) && !world.has(e, 'Livestock')) (by[id] ??= []).push(e); }
  let gone = 0;
  for (const [id, list] of Object.entries(by)) {
    let extra = Math.floor(list.length * share);
    const left = { M: 0, F: 0 };
    for (const e of list) left[world.get(e, 'Sex').sex]++;
    list.sort((a, b) => (world.get(b, 'Age')?.ticks ?? 0) - (world.get(a, 'Age')?.ticks ?? 0));
    for (const e of list) {
      if (extra <= 0) break;
      const sx = world.get(e, 'Sex').sex;
      if (left[sx] <= 2) continue;                                  // siempre quedan 2 parejas
      left[sx]--; extra--; if (selected === e) selected = null; world.destroy(e); gone++;
    }
  }
  toast(gone ? `Se fueron ${gone} animales de la isla` : 'Cambió la cantidad de fauna', 2500);
}
function count(id) { let n = 0; for (const e of world.query('Species', 'Health')) if (world.get(e, 'Species').id === id && !(id === 'human' && world.get(e, 'Brain')?.mad?.z)) n++; return n; }
let landText = '';
function showStats() {
  const s = map.stats;
  landText = `Tierra ${s.land}% · Bosque ${s.forest}% · Montaña ${s.mountain}%`;
}
// La lealtad de un pueblo a su rey, con los motivos, y el botón para sembrar una rebelión.
function loyaltyRow(v) {
  const l = v.loyalty ?? 0.7, why = (v.loyalWhy ?? []).map(q => q[1]).join(', ');
  return `<div class="loyal">${bar(l, l >= 0.55 ? '#5fae3e' : l >= 0.35 ? '#f2c94c' : '#e05d5d')} ${loyaltyWord(v)}${why ? ` <small>(${why})</small>` : ''} <button class="dip" data-dip="revolt:${v.id}"${v.incited != null ? ' disabled' : ''}>Provocar rebelión</button></div>`;
}
let turned = false;                              // el toque ya dio vuelta la ficha (abrió una hoja, volvió, explicó un cuadro)
for (const id of ['panel']) {                    // al soltar y no con 'click': la ficha se redibuja sola y el botón de abajo del dedo puede ser otro
  let down = null;
  $(id).addEventListener('pointerdown', ev => { down = [ev.clientX, ev.clientY]; turned = false; });
  $(id).addEventListener('pointerup', ev => { if (down && !turned && Math.hypot(ev.clientX - down[0], ev.clientY - down[1]) < 8) orders(document.elementFromPoint(ev.clientX, ev.clientY)); down = null; });   // si arrastró, estaba moviendo la lista
}
// La ficha de los reinos: arranca por el del elegido (una persona o un edificio) o, si no, por el del primer pueblo.
function openRealm(id) { selected = null; thing = { k: 'realm', id }; forgetTip(); showPanel(); $('panel').scrollTop = 0; }
function toggleRealms() {
  if (thing?.k === 'realm') { thing = null; showPanel(); return; }
  if (!village) { toast('Todavía no hay reinos: soltá un aldeano desde Vida y va a fundar el primero', 3500); return; }
  const at = selected != null ? world.get(selected, 'Home')?.village ?? world.get(selected, 'Structure')?.village : null;
  closeSides(); openRealm(realmId(villageById(village, at ?? village.id ?? 0)));
}
// Lo que tiene cada reino (ui/goods-card.js). Arranca por el del elegido, o por el que se estaba mirando.
function openGoods(id) { selected = null; thing = { k: 'goods', id }; forgetTip(); showPanel(); $('panel').scrollTop = 0; }
function toggleGoods() {
  if (thing?.k === 'goods') { thing = null; showPanel(); return; }
  if (noTowns()) return;
  const id = thing?.k === 'realm' ? thing.id : realmId(villageById(village, townHere() ?? village.id ?? 0)); closeSides(); openGoods(id);
}
// Las fichas «Pueblos» y «Oficios»: la lista, un pueblo y quién hace qué (ui/town-card.js). Con un solo pueblo se abre ese directamente.
const noTowns = () => { if (village) return false; toast('Todavía no hay ninguna aldea: soltá aldeanos desde Vida y van a fundar la primera', 3500); return true; };
const townHere = () => { const at = selected != null ? world.get(selected, 'Home')?.village ?? world.get(selected, 'Structure')?.village : thing?.k === 'town' || thing?.k === 'jobs' || thing?.k === 'asks' || thing?.k === 'topic' ? thing.id : null; return at ?? null; };
function openTown(t) { selected = null; thing = t; forgetTip(); showPanel(); $('panel').scrollTop = 0; }
function toggleTowns() {
  if (thing?.k === 'towns' || thing?.k === 'town') { thing = null; showPanel(); return; }
  if (noTowns()) return;
  const L = allTowns(world, grid, village); closeSides(); openTown(L.length === 1 ? { k: 'town', id: L[0].id } : { k: 'towns' });
}
function toggleJobs() {
  if (thing?.k === 'jobs') { thing = null; showPanel(); return; }
  if (noTowns()) return;
  closeSides(); openTown({ k: 'jobs', id: townHere() });
}
function toggleAsks() {
  if (thing?.k === 'asks') { thing = null; showPanel(); return; }
  if (noTowns()) return;
  closeSides(); openTown({ k: 'asks', id: townHere() });
}
// Qué pasa en un pueblo y por qué (world/explain.js): un botón por tema.
function toggleTopic(t) {
  if (thing?.k === 'topic' && thing.t === t) { thing = null; showPanel(); return; }
  if (noTowns()) return; let id = townHere(); if (t === 'pray' && id == null) id = allVillages(village).filter(v => v.center).sort((a, b) => pleading(world, b).length - pleading(world, a).length)[0]?.id ?? null;   // los rezos: el pueblo que más pide
  closeSides(); openTown({ k: 'topic', t, id });
}
// Los pedidos a un pueblo (world/plea.js): cada uno lo piensa y contesta; al final se cuenta quién cumplió.
function ask(id, what) {
  const r = askTown(world, grid, villageById(village, id), what, clock.tick); if (r.ok) godAt = clock.tick;
  if (r.text) toast(r.text, 3500); else if (!clock.speed) toast('Te escucharon, pero con el juego en pausa no pueden pensarlo');
  $('panel')._html = null; showPanel();
}
function offer(id, [t, k, ...q]) {
  const x = q.join(':');
  const r = propose(world, grid, village, villageById(village, id), t, k, x === '' ? null : t === 'chief' ? +x : x, clock.tick, peopleOf(id)); if (r.ok) godAt = clock.tick;
  toast(r.text || (clock.speed ? 'Te escucharon: lo van a pensar' : 'Te escucharon, pero con el juego en pausa no pueden pensarlo'), 3500); openTown({ k: 'topic', t, id });
}
// Responder un rezo desde su ficha (world/prayers.js): se usa el poder de verdad, y lo ven los que están cerca.
function hearPrayer(e, id) {
  slices.finish(); const v = villageById(village, id), r = answerPrayer(world, grid, village, v, e, clock.tick, { rain: () => toggleRain(grid), cure: o => { antidote({ e: o }); const s = world.get(o, 'Sick'); if (s && s.kind !== 'mutageno') { world.remove(o, 'Sick'); world.add(o, 'Immune', { ...world.get(o, 'Immune'), until: clock.tick + 8 * TICKS_PER_DAY }); omenOn({ e: o }, 'cure'); } } });
  if (r.ok) { godAt = clock.tick; if (r.omen) { omen(r.omen, r.x, r.y, r.who ?? null); burst(r.x, r.y - 0.3, 'divine'); } feats.did('rezo'); famed(); }
  toast(r.text + (r.ok && !clock.speed ? '. Sacá la pausa para ver cómo lo toma' : ''), 4500); openTown({ k: 'topic', t: 'pray', id });
}
// Pedirles una ofrenda (world/offerings.js).
function wantOf(id, k) { slices.finish(); const r = askOffering(world, grid, villageById(village, id), k, clock.tick); if (r.ok) godAt = clock.tick; if (r.text) toast(r.text + (r.ok && !clock.speed ? '. Sacá la pausa para ver qué hacen' : ''), 4500); openTown({ k: 'topic', t: 'pray', id }); }
// Pedirles una vida, o perdonar al que eligieron (world/sacrifice.js).
function lifeOfOne(id, spare) { slices.finish(); const v = villageById(village, id), r = spare ? spareLife(world, grid, v, clock.tick) : askLife(world, grid, v, clock.tick); if (r.ok) { godAt = clock.tick; if (r.named) { const p = world.get(r.e, 'Position'); burst(p.x, p.y - 0.3, 'divine'); feats.did('perdon'); } famed(); } if (r.text) toast(r.text + (r.ok && !spare && !clock.speed ? '. Sacá la pausa para ver qué hacen' : ''), 4500); openTown({ k: 'topic', t: 'pray', id }); }
// Qué fama tenés después de hacer algo, para los logros.
function famed() { for (const v of allVillages(village)) { const A = v.center && fameOf(world, v); if (A && A.all >= 6) { if (A.k === 'loved') feats.did('diosquerido'); if (A.k === 'cruel') feats.did('diostemido'); } } lookFeats(); }
const prayerNews = a => { if (!a) return; (a.v.log ??= []).push({ day: clock.day, text: a.text }); if (a.v === village) seenLog = a.v.log.at(-1); toast(`${factionOf(a.v).name}: ${a.text}`, 4500); };
const offerNews = a => { (a.v.log ??= []).push({ day: clock.day, text: a.text }); if (a.v === village) seenLog = a.v.log.at(-1); toast(`${factionOf(a.v).name}: ${a.text}`, 5500); };
function pleaNews(a) {
  (a.v.log ??= []).push({ day: clock.day, text: a.text }); if (a.v === village) seenLog = a.v.log.at(-1);
  toast(`${factionOf(a.v).name}: ${a.text}`, 4500);
  if (!a.done && a.all >= 5 && a.yes === a.all) feats.did('pedidotodos'); if (a.done && a.kept) feats.did('pedidocumplido');
  if (!a.done && agreed(a.v, 'siembra') && a.v.auto !== false && !startField(grid, a.v, clock.tick)) expandFarms(grid, a.v, allTowns(world, grid, village).find(t => t.v === a.v)?.n ?? 0);   // la mayoría quiere sembrar: marcan más campo ya, sin esperar al mediodía
  lookFeats();
}
// Uno del pueblo, para Oficios: su cara, su oficio, qué está haciendo y si está enfermo.
const workerOf = e => { const j = tradeOf(world, e), S = world.get(e, 'Sick'), T = world.get(e, 'Brain')?.trade, L = T && [T.got, T.bag].find(b => b && amount(b) > 0), top = world.has(e, 'Leader') ? cap(rankLabel(world, e)) : '';
  return { e, k: j.k, rank: !!top, face: portraitOf(e), name: nameOf(world, e), sub: daysOld(world.get(e, 'Age')?.ticks ?? 0), job: top || j.name, icon: j.icon, now: world.get(e, 'Brain')?.label || 'Descansa', ill: S ? DISEASES[S.kind]?.name ?? '' : '', load: L ? `Lleva ${bundle(L)}.` : '' }; };
function townThing(t) {
  const all = allTowns(world, grid, village); for (const q of all) q.realm = realmId(q.v); if (!all.length) return null;
  if (t.k === 'towns') return townsCard(all, { img: landIcon('home'), crowned: v => isCapital(v) && !v.race && v.polity?.k === 'crown' });
  if (t.k === 'topic') { const T = all.find(q => q.id === t.id) ?? all[0], X = explain(world, grid, village, T.v, t.t, clock.tick, T.people); t.id = T.id; return topicCard(T, all, t.t, X, { img: X?.face != null ? portraitOf(X.face) : landIcon(t.t), face: X?.face != null, O: { ...offerView(world, village, T.v, t.t), faceOf: portraitOf }, offers: x => offersFor(world, village, T.v, t.t, x, T.people) }); }
  const T = all.find(q => q.id === t.id) ?? all[0], v = T.v, jobs = jobsOf(world, T.people), L = v.leader != null && world.has(v.leader, 'Leader') ? v.leader : null; t.id = T.id;   // si ese pueblo se quedó sin gente, el más grande
  if (t.k === 'asks') return asksCard(T, all, { img: townIcon('hut'), kinds: Object.entries(PLEAS).map(([k, p]) => [k, p.say]), S: pleaStatus(v), P: v.plea, past: (v.pleas ?? []).slice(v.plea?.over ? 0 : -6, v.plea?.over ? -1 : undefined).reverse().map(p => [dayText(Math.floor(p.at / TICKS_PER_DAY) + 1), PLEAS[p.what]?.say ?? '', p]), kin });
  if (t.k === 'jobs') return jobsCard(T, all, { img: landIcon('jobs'), jobs, people: T.people.map(workerOf) });
  const inv = storeOfTown(world, v), have = Object.keys(inv?.items ?? {}).filter(k => countOf(inv, k) > 0 && ITEM_NAMES[k]).sort((a, b) => countOf(inv, b) - countOf(inv, a));
  return townCard(T, all, { img: L != null ? portraitOf(L) : townIcon('hut'), face: L != null, race: [politySec(v), econSec(v), faithSec(v), ...raceSecs(v, T.people), customSec(v), talkSec(v, T.people)].filter(Boolean), happy: v.approval ?? 0.6, trade: tradeSec(v),
    sub: [v.race === 'orc' ? (chiefOf(world, v) != null ? `Manda ${nameOf(world, chiefOf(world, v))}, que ganó en el círculo` : 'Sin jefe: se decide en el círculo') : v.race === 'dwarf' || v.race === 'elf' || v.race === 'alien' || v.race === 'neander' ? (headOf(world, v) != null ? `Los guía ${nameOf(world, headOf(world, v))}` : 'Todavía no eligieron quién los guíe') : v.race ? 'No tienen rey: se cuentan todo en la ronda' : isCapital(v) ? `Capital del ${realmName(v)}` : `Pueblo del ${realmName(capitalsOf(village).find(c => (c.id ?? 0) === realmId(v)) ?? v)}`, L != null ? `${cap(rankLabel(world, L))} ${nameOf(world, L)}` : '', v.race ? chiefLine(world, v) : armyLine(world, v)].filter(Boolean).join(' · '),
    store: have.length ? sec('guarda', 'Qué tienen guardado', '', goodsGrid(Object.fromEntries(have.map(k => [k, countOf(inv, k)]))) + `<div class="cpair"><button data-goods="${realmId(v)}"><img class="pix" src="${landIcon('goods')}" alt="">Recursos del reino</button></div>`) : null });
}
// Quién guía a esa raza, en qué etapa está y qué sabe (ui/race-card.js).
const raceSecs = (v, people) => (v?.race && people?.length ? [headSec(world, v, people, kin, v.aim ? (v.race === 'elf' ? elfOrder : v.race === 'alien' ? alienOrder : v.race === 'orc' ? orcOrder : orderText)(v) : ''), stageSec(v), loreSec(v, people.length)] : []);
const politySec = v => { const P = polityRows(world, village, v, clock.tick); return P && sec('gobierno', 'Cómo se gobiernan', P.sum, P.rows.map(([ic, t, d]) => row(ic, t, d)).join('') + head('Qué quiere cada uno') + P.want.map(([ic, t, d]) => row(ic, t, d)).join('') + (P.past.length ? head('Antes de ahora') + P.past.map(([ic, t, d]) => row(ic, t, d)).join('') : ''), 'crown'); };   // world/polity.js
const faithSec = v => { const P = faithRows(world, v); return P && sec('religion', 'En qué creen', P.sum, [...P.who, ...worshipRows(world, v)].map(([ic, t, d]) => row(ic, t, d)).join('') + P.gods.map(g => head(g.head) + g.rows.map(([ic, t, d]) => row(ic, t, d)).join('')).join(''), 'star'); };   // world/faith.js
const econSec = v => { const P = econRows(world, v, clock.tick); return P && sec('economia', 'De quién son las cosas', P.sum, P.rows.map(([ic, t, d]) => row(ic, t, d)).join('') + head('Qué quiere cada uno') + P.want.map(([ic, t, d]) => row(ic, t, d)).join('') + (P.past.length ? head('Antes de ahora') + P.past.map(([ic, t, d]) => row(ic, t, d)).join('') : ''), 'sack'); };   // world/economy.js
const customSec = v => { const C = customRows(v); return C && sec('costumbres', 'Sus costumbres', C.sum, C.rows.map(([ic, t, d]) => row(ic, t, d)).join(''), 'pals'); };   // lo que le quedó de su historia (world/customs.js)
const talkSec = (v, people) => { const C = talkRows(world, v, people ?? [], clock.tick); return C && sec('noticias', 'De qué se habla', C.sum, C.rows.map(([ic, t, d]) => row(ic, t, d)).join(''), 'think'); };   // quién se enteró de qué (world/tidings.js)
const newsSec = e => { const L = newsRows(world, e, village); return L.length ? sec('novedades', 'Lo que sabe', L[0][1].replace(/, el día.*/, ''), L.map(([ic, t, d]) => row(ic, t, d)).join(''), 'think') : null; };
const peopleOf = id => [...world.query('Person', 'Health')].filter(e => !world.has(e, 'Carcass') && (world.get(e, 'Home')?.village ?? 0) === (id ?? 0));
function orders(el) {                                           // órdenes de diplomacia
  const W = el?.closest('[data-town]'), J = el?.closest('[data-jobs]');
  if (W) { const v = villageById(village, +W.dataset.town); openTown({ k: 'town', id: +W.dataset.town }); if (v.center) { unfollow(); focusVillage(v, true); } return; }
  if (J) { openTown({ k: 'jobs', id: +J.dataset.jobs }); return; }
  const N = el?.closest('[data-kin]'); if (N) { kinTree.open(+N.dataset.kin); return; }
  const K = el?.closest('[data-asks]'), A = el?.closest('[data-ask]');
  const X = el?.closest('[data-offer]'); if (X) { offer(+X.dataset.of, X.dataset.offer.split(':')); return; }
  const Li = el?.closest('[data-life],[data-spare]'); if (Li) { lifeOfOne(+Li.dataset.of, !!Li.dataset.spare); return; }
  const Wa = el?.closest('[data-want]'); if (Wa) { wantOf(+Wa.dataset.of, Wa.dataset.want); return; }
  const Z = el?.closest('[data-hear]'); if (Z) { hearPrayer(+Z.dataset.hear, +Z.dataset.of); return; }
  const E = el?.closest('[data-see]'); if (E) { const e = +E.dataset.see; if (!world.has(e, 'Position')) return; const p = world.get(e, 'Position'); selected = e; thing = null; forgetTip(); lookAt(Math.floor(p.x), Math.floor(p.y)); showPanel(); chosen(); return; }
  const Y = el?.closest('[data-topic]');
  if (Y) { openTown({ k: 'topic', t: Y.dataset.topic, id: +Y.dataset.of }); return; }
  if (K) { openTown({ k: 'asks', id: +K.dataset.asks }); return; }
  if (A) { ask(+A.dataset.town2, A.dataset.ask); return; }
  const S = el?.closest('[data-goods]'); if (S) { openGoods(+S.dataset.goods); return; }
  if (el?.closest('[data-towns]')) { openTown({ k: 'towns' }); return; }
  const R = el?.closest('[data-realm]'), G = el?.closest('[data-goto]');
  if (R) { openRealm(+R.dataset.realm); return; }
  if (G) { focusVillage(villageById(village, +G.dataset.goto)); return; }
  const b = el?.closest('[data-dip]');
  if (!b || b.disabled || !village) return;
  const [order, id, from] = b.dataset.dip.split(':'); godAt = clock.tick;
  if (order === 'revolt') {
    const v = villageById(village, +id), r = incite(world, village, v, clock.tick);
    toast(r.text, 4000);
    if (r.ok) { feats.did('rebelion'); lookFeats(); (v.log ??= []).push({ day: clock.day, text: r.text }); if (v !== village) (village.log ??= []).push({ day: clock.day, text: r.text }); seenLog = village.log.at(-1); }
    showStats(); showPanel();
    return;
  }
  if (order === 'gift') {
    const inv = world.get(village.storage, 'Inventory');
    const eat = ['berries', 'wheat', 'bread', 'meat', 'fish', 'milk', ...GOOD_FOOD_LIST];
    if (eat.reduce((n, k) => n + countOf(inv, k), 0) < 10) { toast('No alcanza la comida del almacén para un regalo'); return; }   // primero cuenta: si no alcanza, no se gasta nada
    let need = 10;
    for (const k of eat) { const n = Math.min(need, countOf(inv, k)); if (n > 0) { inv.items[k] -= n; need -= n; } }
  }
  const V = from != null ? villageById(village, +from) : village, U = villageById(village, +id), msg = order === 'war' ? godWar(world, grid, village, V, U, clock.tick) : order === 'peace' ? godPeace(world, village, V, U, clock.tick) : playerOrder(village, +id, order, clock.tick);
  if (order === 'peace' && / firmaron la paz$/.test(msg ?? '')) { feats.did('firma'); lookFeats(); }
  if (msg) { toast(msg, order === 'war' ? 5000 : 3500); if (order === 'gift') (village.log ??= []).push({ day: clock.day, text: msg }); else seenLog = village.log?.at(-1) ?? seenLog; }
  showStats(); if (thing?.k === 'realm') { $('panel')._html = null; showPanel(); }
}
let seenLog;
function checkNews() {                                     // aviso cuando pasa algo en la aldea (el diario guarda 30: se compara la última entrada)
  const last = village?.log?.at(-1) ?? null;
  if (last && last !== seenLog && seenLog !== undefined) toast(last.text);
  seenLog = last;
}
// Su mapa mental: los lugares que recuerda y qué pasó ahí (se borran si no vuelve).
function mapList(b, p, self) {
  const list = p ? mapText(b, p.x, p.y, clock.tick, self) : [];
  return list.length ? head('Su mapa') + recalls(list) : '';
}
// Lo que huele ahora y el viento (para las fichas). m: su mente (Brain o la criatura), k: especie, p: dónde está.
function noseLine(m, k, p) {
  if (!NOSE[k]) return k === 'pfish' || k === 'shark' || k === 'tadpole' || k === 'whale' || k === 'orca' || k === 'krill' ? row('water', 'Bajo el agua no le llega el olor de la tierra: siente el agua que se mueve') : '';
  const sm = smellText(m, p.x, p.y, clock.tick), wd = grid.wind ?? windAt(grid, clock.tick);
  return `${head('Ahora huele')}${sm ? rows('nose', sm) : row('nose', 'Ningún olor que le importe')}${row('wind', 'huele lejos lo que está de ese lado, y casi nada del otro', `Sopla ${windText(wd)}:`)}`;
}
// Los sentidos y la memoria, iguales para todos: tres cuadros, lo que huele, lo que recuerda y su mapa.
function sensesSec({ sight, front, night, ear, nose, mem, extra, map }) {
  return sec('sentidos', 'Qué percibe', `Ve a ${sight} casillas · recuerda ${mem.length ? `${mem.length} ${mem.length === 1 ? 'cosa' : 'cosas'}` : 'nada todavía'}`,
    `${facts([['watch', sight, `casillas ve ${front ? 'al frente' : 'alrededor'}${night ? ', de noche' : ''}`], ['hear', ear, 'casillas oye'], nose != null ? ['nose', cap(noseWord(nose).replace(/huele ?/, '').trim() || 'nada'), 'huele'] : null])}${extra}
    ${head('Recuerda')}${mem.length ? chips(mem.map(t => [recallIcon(t), cap(t).replace(' (', '<small>').replace(/\)$/, '</small>')])) : row('think', 'Todavía no recuerda ningún lugar')}${map}`);
}
// Las ganas de romper un pueblo, si es un mutante (ai/mutant-itch.js).
const itchRow = M => { const t = M && itchText(M, clock.tick); return t ? row('want', t) : ''; };
// Qué piensa: la frase, el plan por pasos, sus ganas en barras y lo demás en renglones.
function thinkSec({ say, plan, wants, cue, learnt, more = '' }) {
  return sec('piensa', 'Qué piensa', say ? `«${say}»` : wants ? `Ganas de ${wants.split(' · ')[0].replace(/ \d+%$/, '')}` : 'Está por decidir qué hacer',
    `${say ? `<p class="say">«${say}»</p>` : ''}${cue ? row('self', cue, 'Se le nota:') : ''}${plan ? head('Su plan') + planSteps(plan) : ''}${wants ? head('Sus ganas ahora') + wantBars(wants) : row('want', 'Está por decidir qué hacer')}${learnt ? head('Aprendió') + learnt.split('; ').map(t => row('book', cap(t))).join('') : ''}${more}`);
}
const kidsText = n => n ? `${n} ${n === 1 ? 'cría' : 'crías'}` : 'Sin crías';
// Cómo es: cada rasgo entre sus dos puntas, y lo que le cambió la vida.
const CHARACTER = [['bold', 'Miedoso', 'Miedosa', 'Valiente', 'Valiente', '#e8a45a'], ['curious', 'Hogareño', 'Hogareña', 'Curioso', 'Curiosa', '#8fd45f'], ['nervous', 'Tranquilo', 'Tranquila', 'Nervioso', 'Nerviosa', '#c08ae0'], ['social', 'Solitario', 'Solitaria', 'Sociable', 'Sociable', '#7ac0d0'], ['active', 'Perezoso', 'Perezosa', 'Inquieto', 'Inquieta', '#f2c94c']];
// Qué tan fuerte salió, contra lo normal de los suyos (world/mettle.js), y a quién venció.
// Los títulos que se ganó, cómo lo tomaron los demás y de quién oyó hablar (world/renown.js).
function fameSec(e, ga) {
  const C = renownCard(world, e), H = heardRows(world, e); if (!C && !H.length) return null;
  const lo = ga('lo', 'la'), T = C?.titles ?? [], n = (q, one, many) => q === 1 ? one : `${q} ${many}`;
  const how = !C || !T.length ? '' : head('Cómo lo tomaron los demás') + (!C.know ? row('pals', 'Todavía no se enteró nadie: se cuenta de boca en boca') : `${C.by.admira ? row('heart', n(C.by.admira, `Una persona ${lo} admira`, `personas ${lo} admiran`)) : ''}${C.by.envidia ? row('tense', n(C.by.envidia, 'Una persona le tiene envidia', 'personas le tienen envidia')) : ''}${C.by.odio ? row('skull', n(C.by.odio, `Una persona no ${lo} perdona`, `personas no ${lo} perdonan`)) : ''}${C.by.asco ? row('tense', n(C.by.asco, 'A una persona le da asco', 'personas le tienen asco')) : ''}${C.by.miedo ? row('danger', n(C.by.miedo, 'Una persona le tiene miedo', 'personas le tienen miedo')) : ''}${C.by.pena ? row('heart', n(C.by.pena, 'A una persona le da pena', 'personas le tienen lástima')) : ''}${C.by.nada ? row('pals', n(C.by.nada, 'Una persona sabe quién es, y le da igual', 'personas saben quién es, y les da igual')) : ''}${C.fear ? row('shield', n(C.fear, 'Un enemigo ya oyó de lo que hizo', 'enemigos ya oyeron de lo que hizo')) : ''}`);
  const count = C ? `${C.win > 1 ? row('sword', `${C.win} seguidas`, 'Peleas ganadas:') : ''}${C.saves ? row('heart', `${C.saves}`, 'Personas que salvó:') : ''}` : '', icon = { admira: 'heart', envidia: 'tense', odio: 'skull', nada: 'pals', asco: 'tense', miedo: 'danger', pena: 'heart' };
  return sec('fama', T.length ? 'Su fama' : C ? 'Lo que va ganando' : 'De quién oyó hablar', T.length ? few(T.map(t => t.name)) : C ? (C.win > 1 ? `${C.win} peleas ganadas seguidas` : `Salvó a ${C.saves === 1 ? 'una persona' : `${C.saves} personas`}`) : H.at(-1)[1].replace(/ \(.*/, ''),
    T.map(t => row(t.icon, `${cap(t.did)}, el día ${t.day}${t.n > 1 ? ` (ya lo hizo ${t.n} veces)` : ''}`, `${t.name}:`)).join('') + how + count + (H.length ? (C ? head('De quién oyó hablar') : '') + H.map(([m, who, t]) => row(icon[m], who, t)).join('') : ''), T.length ? TITLES[T[0].k].icon : 'star');
}
// La edad que va debajo del nombre, igual en todas las fichas: «3 días».
const daysOld = t => { const n = Math.max(0, Math.floor(t / TICKS_PER_DAY)); return `${n} ${n === 1 ? 'día' : 'días'}`; };
// La vida que le queda (world/lifespan.js): el cuadrito del reloj de arena, igual para todos. k: su especie; age y max, en pasos.
const spanText = (t, years) => { const n = Math.round(t / (years ? YEAR : TICKS_PER_DAY)); return n < 1 ? (years ? 'menos de un año' : 'menos de un día') : years ? `${n} ${n === 1 ? 'año' : 'años'}` : `${n} ${n === 1 ? 'día' : 'días'}`; };
function lifeTile(k, e, age, max, ga, { x = null, years = false, young = false } = {}) {
  const left = Math.max(0, max - age), v = left / Math.max(1, max), mean = meanDays(k, x);
  if (LARVA.has(k)) return { k: 'life', icon: 'life', label: 'Vida', v, color: '#8fd45f', warn: v < 0.15, word: 'Cría', means: 'lo que falta para que cambie de cuerpo. Si no llega a tiempo, se muere.' };
  const T = tollRows(tollOf(world, e)), bad = T.find(q => q[1] <= -0.5), good = T.find(q => q[1] >= 0.5), own = mean && Math.round(max / TICKS_PER_DAY) - Math.round(mean);
  const than = !mean ? '' : ` Los de su especie viven unos ${spanText(mean * TICKS_PER_DAY, years)}${Math.abs(own) < Math.max(1, mean * 0.04) ? ', y va parejo' : own > 0 ? ': va para vivir más' : ': va para vivir menos'}.`;
  return { k: 'life', icon: 'life', label: 'Vida', v, color: v < 0.15 ? '#e8a45a' : '#8fd45f', warn: v < 0.15, word: young ? 'Joven' : v > 0.5 ? 'Joven' : v > 0.2 ? ga('Maduro', 'Madura') : 'Al final',
    means: `${left > 0 ? `le quedan más o menos ${spanText(left, years)}.` : `ya vivió más de lo que se esperaba.`}${than}${bad ? ` Lo que más se la acortó: ${bad[0]}.` : good ? ' Se la alarga vivir sano y tranquilo.' : ''}` };
}
// Lo mismo, con el detalle: cuánto vivió, el promedio de los suyos y qué se la alargó o se la acortó.
function lifeRows(k, e, age, max, { x = null, years = false } = {}) {
  const mean = meanDays(k, x), n = d => { const a = Math.abs(d); return `${d > 0 ? '+' : '−'}${a < 9.95 ? a.toFixed(1).replace('.', ',').replace(',0', '') : Math.round(a)} ${a.toFixed(1) === '1.0' ? 'día' : 'días'}`; };
  const T = LARVA.has(k) ? [] : tollRows(tollOf(world, e));
  return (years ? ageBar(age, max, ageText(age), `llegaría a ${spanText(max, true)}`) : ageBar(Math.floor(age / TICKS_PER_DAY), Math.floor(max / TICKS_PER_DAY), undefined, LARVA.has(k) ? `cambia de cuerpo antes de los ${Math.floor(max / TICKS_PER_DAY)}` : undefined))
    + (mean && !LARVA.has(k) ? row('pals', spanText(mean * TICKS_PER_DAY, years), 'Los de su especie viven unos') : '')
    + (T.length ? head('Lo que le cambió la vida') + T.map(([t, d]) => row(d > 0 ? 'heart' : 'skull', n(d), `${cap(t)}:`)).join('') : '');
}
// Cómo andan sus órganos: se gastan con lo que le pasa y con los años.
function organSec(k, e) {
  const V = world.get(e, 'Age') ? organsOf(k, e, tollOf(world, e), senescence(world, e)) : null; if (!V) return null;
  const low = V.reduce((a, b) => (b.v < a.v ? b : a)), word = v => (v > 0.85 ? 'muy bien' : v > 0.6 ? 'bien' : v > 0.35 ? 'gastado' : 'muy mal'), soft = V.find(o => o.weak), many = /s$/.test(soft.name);
  return sec('organos', 'Sus órganos', low.v > 0.6 ? 'Le andan bien' : `Lo que peor le anda: ${low.name.toLowerCase()}`, V.map(o => stat(o.name, o.v, o.v > 0.6 ? '#8fd45f' : o.v > 0.35 ? '#f2c94c' : '#e05d5d')).join('')
    + `<p class="note">${many ? `Nació con ${soft.name === 'Branquias' ? 'las' : 'los'} ${soft.name.toLowerCase()} más ${soft.name === 'Branquias' ? 'flojas' : 'flojos'}` : `Nació con ${soft.name === 'Panza' ? 'la panza más floja' : 'el corazón más flojo'}`} que el resto. El miedo gasta el corazón; el hambre, la panza; la sed, los riñones; y las enfermedades, cada una el suyo. Uno que falla acorta la vida.</p>`);
}
function mettleSec(x, fem) {
  const m = mettleOf(world, x), H = typeof x === 'number' ? world.get(x, 'Brain') : x, won = Object.entries(H?.feat ?? {}).map(([k, n]) => `${aName(k)}${n > 1 ? ` (${n} veces)` : ''}`);
  return sec('fuerza', 'Qué tan fuerte es', mettleText(m, fem), `${gene('Fuerza', m[0])}${gene('Aguante', m[1])}${gene('Maña', m[2])}<p class="note">La raya del medio es lo normal en los suyos. La maña es saber dónde pegar: así, a veces, el más chico le gana al más grande.</p>${won.length ? head('Venció a uno más grande') + won.map(t => row('sword', cap(t))).join('') : ''}`, isStar(m) ? 'star' : 'sword');
}
const poles = (m, ga) => CHARACTER.map(([k, lm, lf, rm, rf, color]) => pole(ga(lm, lf), ga(rm, rf), m[k] ?? 0.5, color)).join('');
const driftRows = t => t ? head('Cambió con la vida') + t.split('; ').map(q => row('star', cap(q))).join('') : '';
// Qué come: su menú en fichitas y, si tiene una, su presa guardada.
function foodSec(mind, id, own, pics = icons) {
  const eats = dietOf(id); if (!eats.length && !own) return null;
  dietText(mind, id);                                                  // le arma los gustos la primera vez
  const M = foodMenu(eats, mind?.taste, pics, k => foodName(k, id), () => true, k => foodNote(id, k));
  return sec('come', 'Qué come', own ? split(own)[0] : few(M.list.map(([, name], i) => i ? name.toLowerCase() : name)), `${own ? rows('meat', own) : ''}${foodGroups(M.list)}`, M.fav ? trimIcon(foodIcon(M.fav, pics)) : undefined);
}
// En qué bioma vive su especie, y si acá está a gusto (world/habitat.js).
function homeSec(id, o, p, e = null) {
  const T = livesText(grid, id, o, p.x, p.y);
  return T && sec('casa', 'Su bioma', T.now ? T.now.split(':')[0] : T.short, `${row('home', T.home, 'Su lugar:')}${row('pals', T.ok, 'También vive bien en:')}${T.body ? row('warm', T.body, 'A gusto:') : ''}${row('info', T.now)}${row('info', e != null ? coatText(world, grid, e) : '')}`);
}

function countFolk() { popByVillage = []; for (const e of world.query('Person', 'Health')) { const k = world.get(e, 'Home')?.village ?? 0; popByVillage[k] = (popByVillage[k] ?? 0) + 1; } villagers = popByVillage[village?.id ?? 0] ?? 0; }   // cuánta gente tiene cada pueblo
// ---- simulación: sistemas en orden, un tick a la vez ----
// Cada yield es un lugar donde el paso puede quedar a medias hasta el cuadro que sigue (core/slices.js). El de LAST va justo antes de mover a los
// animales grandes: de ahí en adelante se hace todo junto.
function simulate() { for (const _ of worldStep()); }
function* parts(system, ...a) { return system.parts ? yield* system.parts(...a) : system(...a); }
function* worldStep() {
  const tick = clock.tick;
  if (grid.arena) { yield* arenaStep(tick); return; }
  if (grid.astray || grid.apart) resettle();
  if (tick % 100 === 0) countFolk();
  for (const d of ruinSystem(world, grid, village, rng, tick)) emptied(d, tick);   // pueblos que quedaron sin nadie, y las ruinas que se van deshaciendo
  const towns = allVillages(village), byId = [];
  for (const v of towns) byId[v.id ?? 0] = v;
  const sim = { w: world, grid, rng, clock, tick, villagers, village, root: village, byId, pop: popByVillage };
  grid.tickNow = tick;                                           // para dibujar huevos a punto de nacer
  const note = text => {                                          // w: noticia del mundo, no de la aldea (world/history.js). Sin aldea, el aviso sale directo
    if (village) (village.log ??= []).push({ day: clock.day, text, w: 1 }); else { toast(text, 3500); noteDown(annalsOf(stats), grid, text, tick); }
  };
  const weatherNews = weatherSystem(grid, rng, tick);
  if (weatherNews) note(weatherNews);
  const lakeNews = lakeSystem(grid, tick);                     // agua dinámica: evaporación, lluvia y deshielo
  if (lakeNews) note(lakeNews);
  if (grid.lakeFlooded) { grid.lakeFlooded = false; rescueStranded(world, grid); }
  if (grid.coneDirty) { grid.coneDirty = false; clearConeOfBeings(world, grid); }   // nadie queda parado sobre el cono de un volcán   // el agua volvió: nadie queda parado adentro
  const fire = fireSystem(grid, rng, tick, world);
  if (fire?.struck != null) note('¡Un rayo de la tormenta prendió fuego el bosque seco!');
  if (fire?.hearth) note(`¡Una chispa del fogón prendió fuego ${fire.hearth.kind === 'hut' ? 'una choza' : 'un edificio'}!`);
  for (const n of fire?.news ?? []) note(n);
  const volc = volcanoSystem(grid, rng, tick, world);            // volcanes: retumbos, erupciones y lava
  for (const n of volc?.news ?? []) note(n);
  ashSystem(grid, tick);
  yield;
  const gust = tornadoTick(world, grid, rng, tick);              // los tornados: deambulan y rompen a su paso
  for (const n of gust?.news ?? []) note(n);
  const blast = bombsTick(world, grid, rng, tick);               // bombas y meteoritos: caen, explotan y dejan cráter
  if (blast) {
    for (const n of blast.news) note(n);
    if (blast.fell) note(`${blast.fell === 1 ? "Quedó en ruinas un edificio" : `Quedaron en ruinas ${blast.fell} edificios`}${blast.roofless ? ` y ${blast.roofless === 1 ? 'una persona' : `${blast.roofless} personas`} sin techo` : ''}`);
  }
  const spill = poursTick(world, grid, rng, tick, params.sea);    // el fuego, la lava y el agua que echa quien juega
  const shake = quakeTick(world, grid, rng, tick);               // los terremotos
  const surf = waveStep(tick);                                   // la gran ola: el mar que se retira y vuelve (world/wave.js)
  for (const n of [...spill?.news ?? [], ...shake?.news ?? [], ...surf?.news ?? []]) note(n);
  if (spill?.land) terrainDirty = true;
  if (spill && playing) { if (spill.land) feats.did('lavatierra'); feats.did('apaga', spill.doused); feats.did('mojado', spill.saved); feats.did('choque', spill.tempered); }
  const rad = radiationSystem(world, grid, tick);                // la tierra radiactiva enferma al que se queda, y sana de a poco
  for (const n of rad?.news ?? []) note(n);
  wasteLife(grid, rng, tick);                                    // y con los días le crece lo suyo
  yield;
  const giant = colosoSystem(world, grid, tick, rng, village);   // los que mutaron (ai/coloso.js)
  for (const n of giant?.news ?? []) note(n);
  for (const [e, c] of [...atomoSystem(world, grid, tick, rng)?.back ?? [], ...sobekSystem(world, grid, tick, rng)?.back ?? [], ...aracneSystem(world, grid, tick, rng)?.back ?? []]) { if (selected === e) { selected = null; thing = { k: c.k === 'spider' ? 'bug' : 'critter', o: c }; } if (chase.who === e) chase.who = c; }   // volvió a ser una criatura chica: la ficha sigue con ella
  rootSystem(world, grid, tick, rng);                                     // las raíces del Raigón (world/roots.js)
  for (const q of rewindSystem(world, grid, tick, rng, village, settleTurned) ?? []) {   // los que cambió el Reloj (world/rewind.js)
    if (q.c) { if (selected === q.e) { selected = null; thing = { k: 'critter', o: q.c }; } if (chase.who === q.e) chase.who = q.c; } else if (q.from) { if (thing?.o === q.from) { thing = null; selected = q.e; } if (chase.who === q.from) chase.who = q.e; }
    note(q.to === 'monkey' ? `${q.name} volvió a ser un mono` : q.to === 'human' ? `${q.name} volvió a ser una persona` : q.from ? `Un mono se paró derecho y miró sus manos: ahora es ${q.name}, neandertal` : `${q.name} se hizo neandertal`); if (q.to === 'neander') { feats.did('reloj'); lookFeats(); }
  }
  for (const q of folkSystem(world, grid, tick, rng, village) ?? []) note(`${q.name} volvió a ser ${q.what}`);   // la gente que mutó, de cualquier raza (ai/folk-kit.js)
  lobizonSystem(world, grid, tick, rng);                         // el lobo que mutó (ai/lobizon.js)
  for (const n of bigfootSystem(world, grid, tick, clock.isNight, grid.weather === 'rain')?.news ?? []) note(n);   // Pie Grande (ai/bigfoot.js)
  unicornSystem(world, grid, tick); curseSystem(world, grid, village, tick, rng); cannibalSystem(world, grid, village, tick); blameSystem(world, grid, village, tick); uniLegend(world, grid, village, tick); dragonLegend(world, grid, village, tick); fairyLegend(world, grid, village, tick); bigfootLegend(world, grid, village, tick); for (const n of grid.uniNews?.splice(0) ?? []) note(n);   // el unicornio y los que lo ven (ai/unicorn.js)
  visitSystem(world, grid, tick, rng, { hour: clock.hour, rain: grid.weather === 'rain' }, LOOKS);   // y el que aparece solo (world/bigfoot-visit.js)
  if (blast?.land || rad?.land || volc?.land || giant?.land) terrainDirty = true;
  if (fire?.destroyed || volc?.destroyed || gust?.destroyed || blast?.destroyed || spill?.destroyed || shake?.destroyed || surf?.destroyed || giant?.destroyed) for (const v of allVillages(village)) {            // casas quemadas: fuera de la lista y sus dueños sin techo
    v.huts = v.huts.filter(h => world.has(h, 'Structure'));
    for (const e of world.query('Home')) { const h = world.get(e, 'Home'); if (h.hut != null && !world.has(h.hut, 'Structure')) h.hut = null; }
  }
  if (fire?.burned) grid.fireKills = (grid.fireKills ?? 0) + fire.burned;
  if (fire?.out) { note(grid.fireKills ? `Se apagó el incendio: murieron quemados ${grid.fireKills} animales e insectos` : 'Se apagó el incendio'); grid.fireKills = 0; }
  dangerSystem(grid, tick);
  teachSystem(world, tick);
  socialSystem(world, tick); lifeSystem(world, tick); aimSystem(world, village, tick); customSystem(world, village, tick); tidingsSystem(world, grid, village, rng, tick);                                   // amistades y rencores entre vecinos                                    // los chicos aprenden el oficio de sus padres                                    // los lugares peligrosos se olvidan con los días
  yield;
  vegetationSystem(grid, tick);
  yield;
  const bugNews = yield* parts(insectSystem, world, grid, rng, tick);         // flores, panales, mariposas, moscas y saltamontes
  if (bugNews) note(bugNews);
  yield;
  socialTick(world, grid, tick);                                // aprenden unos de otros (lo que comen, a quién temerle)
  yield;
  smellSystem(world, grid, tick);                               // olores: cada uno deja su rastro y huele lo que le trae el viento
  yield;
  coldBloodSystem(world, grid, tick);                           // el calor de los reptiles: el sol, la noche y la nieve (world/cold-blood.js)
  bodyHeatSystem(world, grid, tick, id => SPECIES[id]?.maxHp);    // el calor o el frío que siente cada uno donde está (world/body-heat.js)
  yield;
  vitalsSystem(grid, tick);                                     // salud, hambre y energía de los bichos y las criaturas chicas
  yield;
  const critterNews = yield* parts(critterSystem, world, grid, rng, tick);     // patos, ranas, búhos, murciélagos y peces que saltan
  if (critterNews) note(critterNews);
  yield;
  berrySystem(grid, tick);
  tornSystem(grid, tick); harvestSystem(grid, rng, tick);                               // frutales, girasoles, algodón y plantas medicinales: maduran, se caen, rebrotan
  farmSystem(grid, tick);
  yield;
  warrenSystem(sim, note);                                      // madrigueras: inundación, fuego, despensa que se pudre, abandono
  bearDenSystem(sim, note);                                     // las oseras: se inundan, se hunden, quedan sin dueño
  yield;
  treeSystem(grid, tick);
  silt(grid, tick);                                             // el agua vuelve a llenar los pocitos de barro
  noOverlap(grid, world, tick, false);                          // si se levantó algo nuevo, lo que tapaba se corre
  yield;
  fishSystem(grid, tick);
  buildSystem(grid, tick);
  bridgeSystem(world, grid, village, tick);
  yield;
  if (village) {
    // No mostrar una obra nueva hasta que noOverlap haya despejado lo que ocupa.
    for (const _ of villageSystems(tick, towns)) if (grid.buildVersion === grid.apartVersion) yield;
    if (grid.buildVersion !== grid.apartVersion) noOverlap(grid, world, tick, false);
  }
  yield;
  ranchSystem(world, grid, tick, towns);
  roadSystem(grid, tick);
  yield;
  needsSystem(world, grid.weather === 'rain', grid, clock.isNight);
  yield;
  vitalitySystem(sim);                                           // estrés, heridas, enfermedades y vejez de los animales (ai/vitality.js)
  yield;
  for (const n of zombieSystem(world, grid, tick)?.news ?? []) note(n);   // la enfermedad zombie, lo mismo (world/zombie.js)
  for (const n of toxSystem(world, grid, tick)?.news ?? []) note(n);      // los que enfermó el Mutágeno (world/mutagen-sick.js)
  for (const n of plagueSystem(world, grid, tick)?.news ?? []) note(n);   // la peste que manda quien juega (world/plague.js)
  { const rn = rankSystem(world, tick, floatText); if (rn) note(rn); }   // se cruzan los de un grupo: ceden o se miden (ai/rank.js)
  { const mn = movingSystem(world, grid, rng, tick); if (mn) note(mn); }   // los que se mudan porque donde viven no hay comida o agua (ai/moving.js)
  if (tick % TICKS_PER_DAY === 1500) nestsRot(grid, tick);               // los nidos viejos de los gorilas se deshacen (ai/gorillas.js)
  if (tick % TICKS_PER_DAY === 1500) { const cn = castawayDay(world, grid, rng, tick); if (cn) note(cn); }   // a la especie que se quedó sin macho o sin hembra le llega uno nadando
  yield;
  animalLifeSystem(world, grid, rng, tick, clock.isNight);     // compañía, grasa, crías amenazadas y aullidos
  yield;
  if (!grid.arena) { const f = renownSystem(world, grid, village, rng, tick); if (f) { feats.did(f); lookFeats(); } }   // los títulos y la fama (world/renown.js)
  feelingsSystem(world, tick);                                  // lo que siente cada uno (world/feelings.js)
  yield;
  humanNeedsSystem(world, grid, towns, tick);                   // aldeanos: higiene, diversión y calor
  wellSystem(world, grid, towns, tick);                         // cada aldea cava su pozo
  commonsSystem(world, grid, towns, tick, rng);                 // el fogón de la plaza, las colmenas del colmenar
  yield;
  lifespanSystem(world, tick);                                  // lo que a cada uno le acorta o le alarga la vida (world/lifespan.js)
  agingSystem(world);
  petSystem(world, grid, towns, tick);                          // los perros y gatos adoptados: su casa, su familia y las sobras (ai/pets.js)
  yield;
  for (const a of whisperSystem(sim)) answered(a);               // lo que les susurró quien juega: lo piensan y contestan (world/whisper.js)
  yield;
  yield* parts(aiSystem, sim);
  yield LAST;
  movementSystem(world, grid, tick); keepApart(world, grid, tick); clinchTick(world, grid, rng, tick); overboard(world, grid, tick); fordStep(world, grid); ecsSwim(world, grid, tick, rng); ecsOut(world, grid, tick);
  if (grid.naveLog?.aboard) shipGone(world, grid);
  if (grid.nave) { const n = shipTick(world, grid, rng, tick); for (const t of n?.news ?? []) note(t); for (const d of n?.downs ?? []) { feats.did(d.kind === 'madre' ? 'navecae' : 'platocae'); if (d.by != null) feats.did('naveflecha'); lookFeats(); } if (n?.crew) crewDown(n.crew, tick, n.more); }   // la nave nodriza (world/mothership.js)
  rotWrecks(grid, tick);
  airTick(world, grid, rng, tick, held?.up ? held.o : null);     // los que están en el aire: en la mano, en un tornado, en la luz de la nave o cayendo
  whalingSystem(world, grid, village, rng, tick);                // las ballenas varadas y el barco ballenero (world/whaling.js)
  driftSystem(grid, rng, tick);                                  // los troncos que trae el mar a la isla de hielo (world/ice-folk.js)
  boatSystem(world, grid); shipDefense(world, grid, village, rng, tick);   // y los que se defienden desde la cubierta (world/ship-defense.js)
  reproductionSystem(sim, stats);
  hatchSystem(sim, stats);
  { const n = balanceTick(world, grid); if (n && village) note(`La balanza se llevó a la mitad del mundo: ${takenText(n)}`); }   // va justo antes de las muertes: los que alcanza se van en este paso
  const risen = risenSystem(world, grid, tick);                  // los que volvieron de la muerte: quién los ve y cómo lo toma (world/risen.js)
  for (const n of risen?.news ?? []) note(n);
  if (risen?.hugs) { feats.did('reencuentro'); lookFeats(); }
  const lucky = luckSystem(world, grid, tick);
  if (lucky?.saved && !grid.arena) feats.did('milagro');
  if (lucky?.fans && !grid.arena) feats.didMax('seguidores', lucky.fans);
  for (const n of lucky?.news ?? []) note(n);   // el bendecido y el maldito (world/bless.js): después de todo lo que lastima, antes de las muertes
  deathSystem(world, tick, stats);
  offFire(world, grid, tick);                                    // ningún cuerpo ni criatura dormida encima de un fuego (world/off-fire.js)
  lifeStats(stats);                                              // nacimientos y muertes de las criaturas chicas, a las mismas estadísticas
  if (tick % 10 === 0 && playing && deedsTick(deedWorld())) lookFeats();   // lo que quien juega dejó encaminado con la mano (world/deeds.js)
  leanSystem(world, grid, towns, tick, clock);                     // los refugios de ramas de los que no tienen casa (world/lean-to.js)
  farewellSystem(world, grid, towns, tick);                       // los muertos: quién se entera, qué siente y quién se ocupa (world/farewell.js)
  lineageSystem(stats, world, village, tick);                    // de quién es hijo cada uno, para el árbol genealógico (world/lineage.js)
  historySystem(stats, world, grid, village, tick);              // lo que pasó, con su fecha (world/history.js)
  if (tick % (TICKS_PER_DAY / 4) === 0) {                        // cada 6 horas de juego
    const n = popSample(tick);
    countSpecies(stats, n, tick, { names: SPECIES_NAMES, tiny: SMALL, alive: k => (grid.critters ?? []).some(o => o.k === k && !o.gone), animals: animalsIn(n) });
  }
  if (tick % 120 === 0) lookFeats();
}
// Un paso de la gran ola: primero quién se da cuenta, después el agua.
function waveStep(tick) {
  if (!grid.wave) return null;
  const told = waveMinds(world, grid, tick); if (told?.warned && !grid.arena) { feats.did('avisaola'); lookFeats(); }
  return waveTick(world, grid, rng, tick);
}
// El simulador de peleas (world/arena.js): solo la pelea y los poderes de quien juega. Nadie tiene hambre, sueño ni vejez.
function* arenaStep(tick) {
  grid.tickNow = tick;
  const fire = fireSystem(grid, rng, tick, world), gust = tornadoTick(world, grid, rng, tick), blast = bombsTick(world, grid, rng, tick);
  const spill = poursTick(world, grid, rng, tick, params.sea); quakeTick(world, grid, rng, tick); waveStep(tick); volcanoSystem(grid, rng, tick, world);
  if (spill?.land || blast?.land) terrainDirty = true;
  fightGrid(grid); vegetationSystem(grid, tick);
  yield* arenaParts(world, grid, rng, tick);                             // el LAST lo da adentro
  clinchTick(world, grid, rng, tick); arrowSystem(world, grid, tick);
  overboard(world, grid, tick); fordStep(world, grid); ecsSwim(world, grid, tick, rng); ecsOut(world, grid, tick); if (grid.nave) { shipTick(world, grid, rng, tick); rotWrecks(grid, tick); }
  airTick(world, grid, rng, tick, held?.up ? held.o : null);
  { const n = balanceTick(world, grid); if (n) toast(`La balanza se llevó a la mitad: ${takenText(n)}`, 3500); }
  deathSystem(world, tick, stats);
}
const takenText = n => [[n.people, 'persona', 'personas'], [n.animals, 'animal', 'animales'], [n.bugs, 'insecto', 'insectos']].filter(q => q[0]).map(([k, one, many]) => `${k} ${k === 1 ? one : many}`).join(', ').replace(/, ([^,]*)$/, ' y $1');
// Lo que quien juega tiene a la vista, para el Pie Grande que aparece y se va solo. De muy lejos, con la isla entera en pantalla, a alguien metido entre los
// árboles no se lo distingue: ahí cuenta como visto solo el que ya encontró (any).
const onScreen = (x, y) => { const k = cam.z * TILE, sx = x * k + cam.x, sy = y * k + cam.y, m = k * 2.5; return playing && sx > -m && sy > -m && sx < viewW + m && sy < viewH + m; };
const LOOKS = { any: onScreen, sees: (x, y) => cam.z * TILE >= 9 && onScreen(x, y), on: e => selected === e || chase.who === e };
// Cuántos hay de cada especie ahora.
const ANIMALS = ['lion', 'gorilla', 'coloso', 'atomo', 'sobek', 'aracne', 'lobizon', 'engendro', 'socavon', 'encono', 'raigon', 'amasijo', 'bigfoot', 'cow', 'wolf', 'sheep', 'chicken', 'rabbit', 'fox', 'bear', 'deer', 'moose', 'unicorn', 'goat', 'boar', 'pig', 'cerdoli', 'elephant', 'meerkat', 'ratel', 'aardvark', 'otter', 'mouse', 'dog', 'cat', ...SNAKES, 'human'];
function popSample(tick) {
  const n = Object.fromEntries(ANIMALS.map(k => [k, 0]));
  for (const e of world.query('Species', 'Health')) { const id = world.get(e, 'Species').id; if (id in n && !(id === 'bigfoot' && visitOf(world, e))) n[id]++; }   // al que anda de paso no se lo cuenta: hay que encontrarlo
  const k = critterCounts(grid), b = bugCounts(grid), fts = (grid.lakes ?? []).map(L => fishTally(grid, L)), ft = fts[(grid.lakes ?? []).findIndex(L => L.sea)] ?? { big: 0, kid: 0 };
  const tot = o => Object.values(o ?? {}).reduce((a, b) => a + b, 0);
  return { d: Math.floor(tick / TICKS_PER_DAY), b: tot(stats.births), x: tot(stats.deaths), ...n, duck: k.duck + k.duckling, frog: k.frog, owl: k.owl, eagle: k.eagle, vulture: k.vulture, heron: k.heron, shark: k.shark, swallow: k.swallow,
    bat: k.bat, anteater: k.anteater, hopper: b.hopper, cricket: b.cricket, butterfly: b.butterfly, caterpillar: b.caterpillar, fly: b.fly, mosquito: b.mosquito, wriggler: b.wriggler, maggot: b.maggot, beetle: b.beetle, spider: b.spider, dragonfly: b.dragonfly, nymph: b.nymph, torito: b.torito, isoca: b.isoca, worm: b.worm,
    hives: (grid.hives ?? []).length, anthills: (grid.anthills ?? []).length,
    turtle: k.turtle, tortoise: k.tortoise, scorpion: k.scorpion, mole: k.mole, fairy: k.fairy, squirrel: k.squirrel, hedgehog: k.hedgehog, chameleon: k.chameleon, lizard: k.lizard, crab: k.crab, monkey: k.monkey, parrot: k.parrot, toucan: k.toucan, sloth: k.sloth, seal: k.seal, leopard: k.leopard, seaotter: k.seaotter, octopus: k.octopus, axolotl: k.axolotl, urchin: k.urchin, clam: k.clam, coral: k.coral, penguin: k.penguin, polar: k.polar, dragon: k.dragon, piranha: k.piranha, jaguar: k.jaguar, caiman: k.caiman, whale: k.whale, orca: k.orca, krill: Math.round(k.krill * 10) / 10, plankton: Math.round(planktonMean(grid) * 100),
    fish: Math.round((grid.lakes ?? []).reduce((t, L) => t + (L.sea ? 0 : L.fish ?? 0), 0)), seapez: ft.big + ft.kid, fry: fts.reduce((n, q) => n + q.kid, 0), roe: fts.reduce((n, q) => n + q.egg, 0) };
}
// Los animales que hay, para la tarjeta del mundo y el Historial. El krill va en toneladas y no se suma.
const NOT_ANIMAL = new Set(['human', 'fry', 'roe', 'plankton', 'krill']);
const animalsIn = row => GROUPS.reduce((n, g) => n + g.series.reduce((m, [k]) => m + (NOT_ANIMAL.has(k) ? 0 : row[k] ?? 0), 0), 0);
const SMALL = new Set(GROUPS.find(g => g.id === 'small').series.map(q => q[0]).concat(['caterpillar', 'tadpole', 'bee', 'ant', 'termite', ...Object.keys(FOODWEB).filter(k => FOODWEB[k].bug)]));
// Todas las especies, en el orden de los filtros del menú.
const FAUNA_LIST = GROUPS.flatMap(g => g.series).filter(([k], i, all) => k !== 'fry' && k !== 'roe' && k !== 'plankton' && all.findIndex(q => q[0] === k) === i);
const SPECIES_NAMES = FAUNA_LIST.map(([k, name]) => [k, name.toLowerCase().replace(/ \(.*\)/, '')]);   // para el historial
const ICON_OF = { hives: 'hive', anthills: 'anthill', seapez: 'caballa', fry: 'sardina' };
const faunaIcon = k => icons[k] ?? lifeIcon(ICON_OF[k] ?? k) ?? iconHD(ICON_OF[k] ?? k) ?? iconURL(k) ?? '';
// Un pueblo quedó sin nadie: deja de existir (world/ruins.js) y quien lleva la lista de pueblos puede haber cambiado.
function emptied(d, tick) {
  village = d.root;
  territorySystem(grid, village, tick, true, true); terrainDirty = true;
  const text = `Ya no queda nadie en ${d.name}: el pueblo desapareció${d.homes ? ` y ${d.homes === 1 ? 'su casa quedó abandonada' : `sus ${d.homes} casas quedaron abandonadas`}` : ''}`;
  if (village) { (village.log ??= []).push({ day: clock.day, text, w: 1 }); seenLog = village.log.at(-1); paintFactions(world, village); } else { seenLog = null; noteDown(annalsOf(stats), grid, text, tick); }
  epic(`${d.name} quedó vacío`, d.heir ? `La capital del reino pasa a ser ${factionOf(d.heir).name}` : 'Sin nadie que las cuide, sus casas se van a ir cayendo');
  villagers = village ? popByVillage[village.id ?? 0] ?? 0 : 0;
  tools.refresh(); showPanel();
}
// Un pueblo de aliens, de enanos o de orcos (world/alien-folk.js, world/dwarf-folk.js, world/orc-folk.js): con sus propios guerreros (world/race-army.js), sin corrales.
function raceTown(sw, v, towns, tick) {
  if (v.asks && tick % 20 === 0) startAsked(sw, grid, v);           // lo que pidió quien juega va primero
  if (v.race === 'elf') elfTownSystem(sw, world, grid, v, rng, tick);
  else if (v.race === 'dwarf') dwarfTownSystem(sw, world, grid, v, rng, tick);
  else if (v.race === 'orc') { orcTownSystem(sw, world, grid, v, rng, tick); if (v.resettled) { v.resettled = undefined; territorySystem(grid, village, tick, true); clearRoofs(grid, world); noOverlap(grid, world, tick); } }   // clavaron el tótem en otro lado
  else if (v.race === 'neander') neanderTownSystem(sw, world, grid, v, rng, tick);
  else alienTownSystem(sw, world, grid, v, rng, tick, stats);
  armySystem(sw, grid, v, tick);                                    // quién se hace guerrero (world/race-army.js)
  if (v.raised) { v.raised = undefined; clearRoofs(grid, world); noOverlap(grid, world, tick); }   // terminaron su primera obra (world/race-start.js)
  familySystem(sw, tick);
  const note = text => { if (text) (v.log ??= []).push({ day: clock.day, text }); };
  note(spoilSystem(sw, v, tick)); pantrySystem(sw, v, tick); sackedSystem(sw, v, tick); note(evacSystem(sw, grid, v, tick)); hearthSystem(sw, grid, v, tick);
  const gone = exodus(sw, world, grid, village, v, rng, tick); if (gone) { note(gone); territorySystem(grid, village, tick, true); }
}
// Lo que solo existe cuando ya hay gente: reinos, diplomacia, comercio, talleres, salud.
function* villageSystems(tick, towns) {
  arrivals(tick);
  if (tick % 100 === 0) for (const v of allVillages(village)) campfire(tick, v);
  yield* territorySystem.parts(grid, village, tick);
  if (tick % 10 === 0) yield;
  encroachSystem(world, grid, village, tick);                     // quién construye del otro lado de la frontera
  bruiseSystem(world, grid, tick); arrowSystem(world, grid, tick); raySystem(grid, tick);
  claimSystem(world, grid, village, rng, tick);                    // de quién es cada veta, y quién saca en lo ajeno
  if (tick % 600 === 0) paintFactions(world, village);
  marooned(tick);
  shopSystem(world, grid, village, tick); econSystem(world, village, tick, grid);                                // de quién son las cosas y cómo se las cambian (world/economy.js)
  faithSystem(world, grid, village, tick);                         // en qué cree cada uno (world/faith.js)
  for (const a of prayerSystem(world, grid, village, tick)) prayerNews(a);
  for (const a of riteSystem(world, grid, village, tick)) { toast(`${factionOf(a.v).name}: ${a.text}`, 5500); if (a.how === 'done') { beam(a.x, a.y, true); burst(a.x, a.y - 0.3, 'divine'); famed(); } if (a.how === 'refused' || a.how === 'stopped') feats.did('senegaron'); }   // la vida que pediste (world/sacrifice.js)
  for (const a of offeringSystem(world, grid, village, tick)) { prayerNews(a); if (a.first) feats.did('ofrenda'); if (a.end?.love >= 5) feats.did('porcarino'); }   // lo que les pediste (world/offerings.js); arriba, lo que te piden, y cómo toman tu respuesta (world/prayers.js)
  worshipSystem(world, grid, village, tick);                       // los altares, las fiestas y los herejes (world/worship.js)
  politySystem(world, village, tick);                              // cómo se gobierna cada pueblo, y si lo cambian (world/polity.js)
  if (tick % 300 === 0) { crownSystem(world, village, tick); revolts(revoltSystem(world, grid, village, rng, tick), tick); }
  diplomacySystem(world, grid, village, rng, tick); disciplineSystem(world, grid, village, tick);
  if (tick % 300 === 0) settleWars(world, village, tick);
  resourceWar(needSystem(world, grid, village, rng, tick));        // qué le falta a cada reino y qué decide su rey
  tradeSystem(world, village, rng, tick, grid);
  envoySystem(world, grid, village, rng, tick);                    // los enviados entre razas (world/envoy.js)
  raceWarSystem(world, grid, village, rng, tick);                  // las guerras entre razas (world/race-war.js)
  if (village.headline) { epic(village.headline.title, village.headline.text); village.headline = undefined; sound.chime(true); }
  mineUpkeep(world, grid, tick);
  settled(settlerSystem(world, grid, village, rng, tick), tick);   // el que quiere se va con otros a fundar su pueblo
  for (const a of offerSystem(world, grid, village, tick)) offerNews(a);   // lo que quien juega les propuso (world/proposals.js)
  for (const a of pleaSystem(world, grid, village, tick)) pleaNews(a);   // lo que quien juega les pidió a los pueblos (world/plea.js)
  ordersSystem(world, grid, village, rng, tick);                   // condenas, miedo y los que echan del pueblo (world/orders.js)
  firstSights(world, grid, towns, tick);                           // la gente que ve por primera vez a un alien
  for (const v of towns) {                                       // cada aldea con su gente
    const sw = scoped(world, v.id ?? 0);
    if (v.race) {
      raceTown(sw, v, towns, tick); const st = starting(world, v), run = st && (v.evac || firstDone(st) < FIRST_WORK[v.race].parts / 2) ? safePlaceSystem(sw, world, grid, village, v, rng, tick) : null;   // recién llegados y con fieras al lado: se van a otro lugar, como la gente
      if (run) { (v.log ??= []).push({ day: clock.day, text: run.text }); if (v !== village) toast(run.text); if (run.moved) { st.rise = undefined; st.name = 'Lugar de reunión'; territorySystem(grid, village, tick, true); noOverlap(grid, world, tick); } }
      continue;
    }
    const ice = iceTown(grid, v); if (ice) { iceTownSystem(sw, grid, v, rng, tick); raiseWorks(sw, grid, v); } else { v.ice = undefined; yield* housingSystem.parts(sw, grid, v, tick); }   // en la isla de hielo se vive de otra manera: iglús
    familySystem(sw, tick);
    societySystem(sw, v, tick, village, grid);
    militarySystem(sw, grid, v, tick);
    smokeSystem(world, grid, towns, v, tick);                     // el pueblo atacado pide ayuda con humo (succor.js)
    if (tick % 300 === 0) yield;
    if (tick % 50 === 0) yield* keepMill.parts(sw, grid, v, tick, popByVillage[v.id ?? 0] ?? 0);   // el lugar del molino, antes de que lo ocupen las casas
    workshopSystem(sw, grid, v, tick);
    mineSystem(sw, grid, v, tick);                                // la mina de carbón
    dryingSystem(sw, grid, v, tick, clock.isNight);
    potterySystem(sw, grid, v, tick);                             // vasijas y ladrillos de barro (pottery.js)
    sackedSystem(sw, v, tick);                                    // los que vuelven y encuentran su casa saqueada (world/sack-homes.js)
    pantrySystem(sw, v, tick);                                    // la despensa de cada casa (world/pantry.js)
    const spoil = spoilSystem(sw, v, tick);                       // la comida guardada se echa a perder de a poco
    if (spoil) (v.log ??= []).push({ day: clock.day, text: spoil });
    const evac = evacSystem(sw, grid, v, tick);                    // volcán cerca: evacuar y volver
    if (evac) (v.log ??= []).push({ day: clock.day, text: evac });
    const gone = exodus(sw, world, grid, village, v, rng, tick);   // el pueblo que quedó en tierra radiactiva se muda
    if (gone) { (v.log ??= []).push({ day: clock.day, text: gone }); territorySystem(grid, village, tick, true); }
    const flee = safePlaceSystem(sw, world, grid, village, v, rng, tick);   // si el lugar es muy peligroso, buscan otro
    if (flee) { (v.log ??= []).push({ day: clock.day, text: flee.text }); if (v !== village) toast(flee.text); if (flee.moved) { territorySystem(grid, village, tick, true); noOverlap(grid, world, tick); } }
    const coldNews = hearthSystem(sw, grid, v, tick);                // en la tierra nevada cada casa quema leña; sin leña hay frío
    if (coldNews) (v.log ??= []).push({ day: clock.day, text: coldNews });
    lampSystem(sw, v, tick);                                      // las lámparas de aceite, al anochecer
    if (!ice) goalSystem(sw, grid, v, tick);                                // metas del líder, por pasos
    dreamSystem(sw, v, tick);                                     // gustos y sueños de cada uno
    for (const t of merchantSystem(sw, v, rng, tick) ?? []) (v.log ??= []).push({ day: clock.day, text: t });   // mercaderes ambulantes y regateo
    councilSystem(sw, grid, v, tick);                             // la reunión que llama el que anda preocupado (world/together.js)
    const quit = giveUpSystem(sw, grid, v, tick);                 // las obras que nadie quiere hacer se dejan (world/give-up.js)
    if (quit) (v.log ??= []).push({ day: clock.day, text: quit });
    tasksSystem(sw, grid, v, tick);
    troubleSystem(sw, grid, v, tick);                              // qué madrigueras les traen problemas
    if (tick % 300 === 0) yield;
    const pen = !ice && (yield* planPens.parts(sw, grid, v, tick, popByVillage[v.id ?? 0] ?? 0));
    if (pen) (v.log ??= []).push({ day: clock.day, text: pen });
    const tr = !ice && v.center && planTroughs(grid, v, pensOf(grid, v), tick);      // el bebedero y el comedero (world/troughs.js)
    if (tr) (v.log ??= []).push({ day: clock.day, text: tr });
  }
  for (const id of techSystem(world, grid, village, tick)) { const t = TOOLS.find(q => q.id === id); (village.log ??= []).push({ day: clock.day, text: `Desbloqueado: ${t?.label ?? id}` }); tools.refresh(); }
  for (const v of towns) {
    const sw = scoped(world, v.id ?? 0);
    diseaseSystem(sw, v, rng, tick);
    healerSystem(sw, v, tick);
    stressSystem(sw, grid, v, rng, tick);
    if (v.ice || v.race) continue;                                           // sin calles, sin campos: es hielo
    townSystem(sw, grid, v, tick, village);
    streetSystem(sw, grid, v, tick);
    if ((tick % TICKS_PER_DAY === TICKS_PER_DAY / 2 || ((v.sowGap ?? 0) > 20 && tick % (TICKS_PER_DAY / 4) === 0)) && v.auto !== false && !startField(grid, v, tick)) {
      yield;
      yield* expandFarms.parts(grid, v, popByVillage[v.id ?? 0] ?? 0);   // campos de trigo alrededor
    }
  }
}
// Unos aldeanos llegaron adonde querían vivir: hay un pueblo nuevo en el mapa.
function settled(news, tick) {
  if (!news) return;
  territorySystem(grid, village, tick, true); paintFactions(world, village);
  countFolk();   // para el rótulo, sin esperar a la próxima cuenta
  const [x, y] = news.v.center; burst(x + 0.5, y + 0.3, 'dust');
  epic(`Nace ${factionOf(news.v).name}`, news.free ? `${news.names} se fueron de ${factionOf(news.from).name} por su cuenta y fundaron un reino aparte.` : `${news.names} se fueron de ${factionOf(news.from).name} por su cuenta. El pueblo sigue siendo del ${realmName(news.cap)}.`); sound.chime(true);
}
// Un rey fue a la guerra por algo que le falta.
function resourceWar(news) {
  if (!news) return;
  epic(`Guerra por ${THE[news.item]}`, `Al ${realmName(news.a)} le falta: ${news.king} le declaró la guerra al ${realmName(news.b)}.`); sound.chime(true);
}
// Un pueblo se separó del reino, volvió o quedó libre: cambian los colores y el mapa, y lo grande se anuncia.
function revolts(news, tick) {
  if (!news) return;
  territorySystem(grid, village, tick, true); paintFactions(world, village);
  const name = factionOf(news.v).name;
  if (news.kind === 'revolt') { epic(`¡${name} se rebeló!`, news.v.brokeFrom != null ? `Ahora es un reino aparte, y el ${realmName(news.cap)} le declaró la guerra.` : `Ahora es un reino aparte, y el ${realmName(news.cap)} lo dejó ir en paz.`); sound.chime(true); }
  else if (news.kind === 'back') epic(`${name} se rindió`, `Vuelve a ser un pueblo del ${realmName(news.cap)}.`);
  else epic(`${name} es libre`, `El ${realmName(news.cap)} lo reconoció como un reino aparte.`);
}
// Modo Dios: cuando el lugar de reunión junta 8 de madera y hay un adulto al lado, arman el campamento con fogata.
function campfire(tick, v = village) {
  if (v?.storage == null || !world.has(v.storage, 'Structure')) return;
  kitSystem(world, v, tick); const st = world.get(v.storage, 'Structure');
  if (st?.kind !== 'stash' || v.race || iceTown(grid, v)) return;
  const inv = world.get(v.storage, 'Inventory'), [cx, cy] = v.center;
  if (countOf(inv, 'wood') < 8) return;
  let near = false;
  for (const e of world.query('Person', 'Position')) { const p = world.get(e, 'Position'); if (Math.hypot(p.x - cx - 0.5, p.y - cy - 0.5) < 2.5 && lifeStage(world, e) !== 'young') near = true; }
  if (!near) return;
  inv.items.wood -= 8; st.pack = undefined; st.kind = 'camp'; st.name = 'Campamento';
  clearRoofs(grid, world);                                                  // si se instalaron sobre un campo viejo, lo levantan
  noOverlap(grid, world, tick);                                             // y las plantas, piedras y árboles que tapaba la carpa
  burst(cx + 0.5, cy + 0.3, 'spark'); burst(cx + 0.5, cy, 'smoke');
  (v.log ??= []).push({ day: clock.day, text: 'Los aldeanos armaron su campamento y encendieron la primera fogata' });
}
// Modo Dios: 8 días después del primer aldeano llegan por mar otros dos pueblos (con ellos vuelven la diplomacia y el comercio).
function arrivals(tick) {
  if (true || village.godStart == null || village.rivalsCame ||   // Anibal: no aparecen pueblos que él no puso
      tick - village.godStart < 8 * TICKS_PER_DAY) return;
  village.rivalsCame = true;
  const rivals = foundRivals(world, grid, rng, village, 2);
  if (!rivals.length) return;
  for (const v of rivals) v.founded = tick;
  territorySystem(grid, village, tick, true); paintFactions(world, village);
  for (const v of rivals) { const [x, y] = v.center; beam(x + 0.5, y + 0.5); }
  (village.log ??= []).push({ day: clock.day, text: `Llegaron otros pueblos desde el mar: ${rivals.map(v => factionOf(v).name).join(' y ')}` });
}

// ---- vista ----
let viewW = 0, viewH = 0;                                              // medida del mapa en la página (se guarda: preguntarla en cada cuadro obliga al navegador a recalcular)
function resize() {
  const real = window.devicePixelRatio || 1;
  dpr = Math.min(real, maxRes); viewW = stage.clientWidth; viewH = stage.clientHeight;
  topCv.width = Math.round(viewW * dpr); topCv.height = Math.round(viewH * dpr); topV = -1;
  cv.width = gpuOn ? 1 : topCv.width; cv.height = gpuOn ? 1 : topCv.height;   // si dibuja la placa, el lienzo 2D no ocupa memoria (sigue recibiendo los toques)
  const soft = Math.abs(real / dpr - Math.round(real / dpr)) > 0.01 ? 'auto' : '';   // si no es un múltiplo justo, estirado parejo
  for (const c of [cv, glCv, topCv]) c.style.imageRendering = soft;
}
// Ver todo: encuadra la tierra (con un margen de mar), no el rectángulo entero; el mar sigue más allá del mapa.
function fitView() {
  chase.stop();
  let x0 = map.W, y0 = map.H, x1 = -1, y1 = -1;
  if (grid?.arena) {                                                   // una pelea: a los que siguen en pie
    for (const f of grid.arena.list) { const p = f.dead ? null : f.c ?? world.get(f.e, 'Position'); if (p) { x0 = Math.min(x0, p.x - f.a - 1); x1 = Math.max(x1, p.x + f.a + 1); y0 = Math.min(y0, p.y - 2.2); y1 = Math.max(y1, p.y + 1.5); } }
    const vw = stage.clientWidth, vh = stage.clientHeight, top = vw < 700 ? 150 : 96, low = 90, w = Math.max(9, x1 - x0) * TILE, h = Math.max(6, y1 - y0) * TILE;
    cam.z = Math.min(vw / w * 0.94, (vh - top - low) / h, 6); cam.x = vw / 2 - (x0 + x1) / 2 * TILE * cam.z; cam.y = top + (vh - top - low) / 2 - (y0 + y1) / 2 * TILE * cam.z; return;
  }
  for (let y = 0; y < map.H; y++) for (let x = 0; x < map.W; x++) if (map.bio[y * map.W + x] >= FIRST_LAND) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) { cam.fit(stage.clientWidth, stage.clientHeight, map.W * TILE, map.H * TILE); return; }
  const m = 6; x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(map.W - 1, x1 + m); y1 = Math.min(map.H - 1, y1 + m);
  const top = 50, bottom = 8;                                         // lugar para el reloj arriba
  const vw = stage.clientWidth, vh = stage.clientHeight - top - bottom, w = (x1 - x0 + 1) * TILE, h = (y1 - y0 + 1) * TILE;
  cam.z = Math.min(vw / w, vh / h);
  cam.x = (vw - w * cam.z) / 2 - x0 * TILE * cam.z; cam.y = top + (vh - h * cam.z) / 2 - y0 * TILE * cam.z;
}
// La capa de los carteles está casi siempre vacía. Borrarla igual en cada cuadro obligaba al navegador a rearmarla y a mezclar una pantalla
// entera transparente: vacía no se toca y, si sigue así un rato, se esconde. gpuV es la cuenta de lo que se le pinta (render/gpu.js).
function restTop() {
  topIdle = topCv.gpuV === topV ? topIdle + 1 : 0;
  const v = topIdle > 60 ? 'hidden' : ''; if (topCv.style.visibility !== v) topCv.style.visibility = v;
}
const clearTop = () => { if (topV >= 0 && topCv.gpuV === topV) return; topCtx.setTransform(1, 0, 0, 1, 0, 0); topCtx.clearRect(0, 0, topCv.width, topCv.height); topCtx.setTransform(dpr, 0, 0, dpr, 0, 0); topV = topCv.gpuV ?? -1; };
function draw(share = false) {
  const [qx, qy] = quake(grid, cam, TILE, viewW, viewH, performance.now());   // una explosión cerca sacude la vista un momento
  const [ex, ey] = tremor(grid, cam, TILE, viewW, viewH, performance.now(), clock.tick, strength);   // y un terremoto, mientras dura
  cam.x += qx + ex; cam.y += qy + ey;
  if (gpuOn) gpu.where = share ? whereNow : null; if (share) eye.see(cam, viewW, viewH);
  if (!share || qx || qy || ex || ey || !paintShare()) { half = null; if (share) relay.cuts++; const a = performance.now(); paintWorld(share); relay.whole(performance.now() - a); }
  cam.x -= qx + ex; cam.y -= qy + ey;
}
// ---- el dibujo por relevos (render/relay.js) ----
const relay = new Relay(), eye = new Eye();
tellOwner((kind, o) => gpuOn && gpu.mark(kind, typeof kind === 'string' ? o : null));
let simSpent = 0;                                                       // ms que llevó el mundo en este cuadro
let relaying = false, half = null, shownKey = '', shownCam = null, topKey = '';   // half: el dibujo que se está armando de a pedazos; shownKey y shownCam: el tamaño de la pantalla y la cámara del último; topKey: la de los carteles
const viewKey = () => `${viewW}|${viewH}|${dpr}|${shadersOn}`, camKey = () => `${cam.x}|${cam.y}|${cam.z}`;
// La cámara de un dibujo con margen: no se mueve mientras se arma. Cae en un punto justo de la pantalla: así, al cambiar un dibujo por otro, nada salta de a un punto.
const camWith = ([l, t]) => ({ x: Math.round((cam.x + l) * dpr) / dpr, y: Math.round((cam.y + t) * dpr) / dpr, z: cam.z });
const dropPaint = () => { half = null; shownKey = ''; };                   // el mundo cambió por otro o quien juega tocó algo: el próximo se dibuja entero
// Dónde está ahora cada uno que el pincel anotó, en casillas de la pantalla (ya con la altura descontada). null: se queda donde se lo dibujó.
function whereNow(kind, o, was) {
  if (kind === 'critter') {
    if (o.rx == null) return null;
    const g = glided(o); if (g) return [g.rx, g.ry - g.rz];
    const m = o.mom && typeof o.mom === 'object' ? glided(o.mom) : null; return m && [m.rx, m.ry - m.rz];   // la cría que va encima de la madre
  }
  if (kind === 'bug') return bugNow(o, performance.now());
  return kind === 'e' ? bodyNow(world, o, clock.alpha, was) : null;
}
// La hora del mundo que usan los dibujos para mover a cada uno entre un paso y el siguiente.
function worldHour() {
  grid.speed = clock.speed; grid.tickAlpha = clock.now - (grid.tickNow ?? clock.tick); grid.midStep = clock.mid;
  worldTime((grid.tickNow ?? 0) + grid.tickAlpha, grid.midStep);
}
// Un cuadro con un pedazo del dibujo que viene y, si no se terminó, el último otra vez con cada uno en su lugar. false: no se puede, va entero.
function paintShare() {
  const key = viewKey();
  if (!gpuOn || !gpu.ready || key !== shownKey) return false;
  const vw = viewW, vh = viewH, fx = shadersOn && shaders?.ok, now = performance.now(), ctx = gpu;
  worldHour();
  try {
    if (!half) {
      const pad = eye.pad(cam, vw, vh, relay.most * 2 + 1), from = camWith(pad);
      if (!gpu.begin(topCv.width, topCv.height, fx, dpr, pad)) return false;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.imageSmoothingEnabled = false;
      paintedAt = now; startPoses(now); half = { it: worldParts(ctx, from, vw + pad[0] + pad[2], vh + pad[1] + pad[3], now), ms: 0, from };
    } else gpu.back();
    gpu.look(cam, shownCam, dpr); const old = gpu.covers(true);          // ¿el último todavía llena la pantalla? Si no, hay que terminar ya el que viene
    gpu.look(cam, half.from, dpr); if (!gpu.covers(false)) return false;
    meter.part(); const most = old ? relay.share(frameTime(now), behind(), simSpent) : 1e9;
    let done = false; do done = half.it.next().done; while (!done && (gpu.spilled || performance.now() - now < most));
    const a = performance.now(), whole = half.ms += a - now;
    if (done) { shownCam = half.from; half = null; } else gpu.look(cam, shownCam, dpr);
    gpu.over(done, TILE * shownCam.z, dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.imageSmoothingEnabled = false;
    paintOver(ctx, vw, vh, now, fx, done); meter.part('(dibujos enteros por cuadro)', +done);
    const light = performance.now() - a; relay.light += (light - relay.light) * 0.1; if (done) relay.whole(whole + light);
  } catch (err) { console.warn('El dibujo por relevos se cortó y va entero:', err); dropPaint(); return false; }   // algo que se estaba dibujando dejó de existir en el medio
  return true;
}
// Lo que dura un cuadro, en ms: 60 por segundo, o menos si así se eligió. Si la pantalla es más rápida y se dibuja uno de cada tantos, puede ser menos: a 145 Hz
// con tope de 60 va uno de cada dos, y cada uno tiene 13,8 ms. Con la cuenta de 16,7 se pasaba siempre y se perdía el siguiente (v950).
const frameTime = now => { const most = 1000 / Math.min(60, wantFps(now)); return beatMs && beatMs < most * 0.94 ? beatMs : most; };
const behind = () => clock.queue > 1 || (clock.speed > 3 && pace.real != null && pace.real < clock.speed * 0.93);
// Solo los seres y lo que tiene bulto, en el mismo orden que paintWorld y a la misma hora que el último cuadro: así pointed.js sabe de
// quién es cada punto. Un dibujo nuevo que se pueda tocar va en los dos lados.
function paintBeings(ctx, vw, vh, now) {
  const dark = clock.darkness(), bug = thing?.k === 'bug' ? thing.o : null;
  drawBugs(ctx, grid, cam, vw, vh, now, dark, 'ground', bug); drawCritters(ctx, grid, cam, vw, vh, now, dark, 'ground', thing);
  setPicked(thing); drawEntities(ctx, world, cam, selected, now, grid, clock.alpha);
  drawCritters(ctx, grid, cam, vw, vh, now, dark, 'farm', thing);
  drawBugs(ctx, grid, cam, vw, vh, now, dark, 'air', bug); drawCritters(ctx, grid, cam, vw, vh, now, dark, 'air', thing);
}
function paintWorld(share = false) {
  const vw = viewW, vh = viewH, pad = share && gpuOn ? eye.pad(cam, vw, vh, relay.most * 2 + 1) : [0, 0, 0, 0], from = share ? camWith(pad) : { x: cam.x, y: cam.y, z: cam.z };
  const fx = shadersOn && shaders?.ok;                                 // con shaders, la noche y las luces las pone la placa de video
  if (gpuOn && !gpu.begin(topCv.width, topCv.height, fx, dpr, pad)) return setGpu(false), paintWorld();   // se perdió la placa: sigue el lienzo 2D
  const ctx = gpuOn ? gpu : ctx2d;   // quién pinta los sprites
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;
  const now = paintedAt = performance.now(); startPoses(now); meter.part();
  worldHour();
  if (gpuOn) gpu.look(cam, from, dpr);
  for (const it = worldParts(ctx, from, vw + pad[0] + pad[2], vh + pad[1] + pad[3], now); !it.next().done;);
  if (gpuOn) { gpu.over(true, TILE * cam.z, dpr); shownCam = from; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.imageSmoothingEnabled = false; shownKey = viewKey(); }
  paintOver(ctx, vw, vh, now, fx, true);
}
// El mundo, de abajo para arriba. Cada yield es un lugar donde puede quedar a medias hasta el cuadro que viene.
// cam: la del dibujo, que puede llevar un margen y no se mueve hasta terminarlo; vw y vh, lo que mide con ese margen.
function* worldParts(ctx, cam, vw, vh, now) {
  syncWater(map, params.sea, grid);
  drawOpenWater(ctx, cam, now, vw, vh);
  const land = c => { ctx.imageSmoothingEnabled = cam.z < 1; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(c, cam.x, cam.y, map.W * TILE * cam.z, map.H * TILE * cam.z); ctx.imageSmoothingEnabled = false; };   // de lejos, achicado suave
  groundView(cam, vw, vh, TILE); syncDigs(grid); syncFields(grid);
  land(groundCanvas());                                 // arena, pastos y sierra
  meter.part('suelo'); yield; drawGrass(ctx, grid, cam, vw, vh, now); meter.part('pasto');              // pasto del alto que tiene de verdad: corto donde pastan, alto donde no
  yield; const white = snowCanvas(); if (white) land(white);                       // el manto de la tierra nevada
  drawWaterBody(ctx, cam, vw, vh); drawOctoDens(ctx, grid, cam, vw, vh, now); drawWaterMotion(ctx, cam, now, vw, vh);   // mar y lagos: la orilla corta el pasto y la nieve, y el lago que bajó deja barro
  drawWave(ctx, grid, cam, TILE, vw, vh, clock.now);                 // la gran ola, y lo mojado que deja
  yield; drawBurnt(ctx, grid, cam, TILE, vw, vh); drawWetGround(ctx, grid, cam, TILE, vw, vh, clock.now);
  drawVolcanoes(ctx, grid, cam, now, vw, vh, clock.darkness(), thing?.k === 'volcano' ? thing.o : null);     // conos, roca volcánica y ceniza
  drawLava(ctx, grid, cam, now, vw, vh);
  drawCraters(ctx, grid, cam, now, vw, vh, clock.darkness());
  if (cam.z < HD_Z) drawOres(ctx, grid, cam, now, vw, vh);            // de cerca se ordenan con árboles y animales (drawEntities)
  meter.part('agua y volcanes'); yield; drawNests(ctx, cam, vw, vh, now);
  yield; drawFlowers(ctx, grid, cam, vw, vh, now, thing?.k === 'herb' ? thing.i : -1); yield; drawHerbs(ctx, grid, cam, vw, vh, now, thing?.k === 'herb' ? thing.i : -1, thing?.k === 'torn' ? thing.i : -1);   // matas útiles y fruta caída
  if (thing?.k === 'clutch') { const o = thing.o, at = { caiman: ['cai', o.nest?.x, o.nest?.y], duck: ['duc', o.nx, o.ny], tortoise: ['tor', o.x, o.y], turtle: ['tur', o.x, o.y] }[thing.kind]; if (at) drawDigPick(ctx, cam, digOf(`${at[0]}${at[1]},${at[2]}`)); else drawBedPick(ctx, cam, o.x, o.y); }
  else if (thing?.k === 'anthill') drawDigPick(ctx, cam, digOf(`ant${thing.o.x},${thing.o.y}`)); else if (thing?.k === 'burrow') drawDigPick(ctx, cam, digOf('bur' + thing.o.id)); else if (thing?.k === 'cama') { const b = bedNow(grid, clock.tick, thing); if (b?.key) drawDigPick(ctx, cam, digOf(b.key)); else if (b?.kind === 'lizard') drawCrackPick(ctx, cam, b.x, b.y, lizardDot(cam)); else if (b) drawBedPick(ctx, cam, b.x, b.y); } else if (thing?.k === 'ore') drawDigPick(ctx, cam, digOf('ore' + thing.i)); else if (thing?.k === 'sierra') drawDigPick(ctx, cam, (thing.w ??= rockPatch(grid, thing.i)));   // hormigueros, madrigueras y nidos son parte del suelo: solo falta el borde del elegido
  drawWasteLife(ctx, grid, cam, vw, vh, now);                        // hongos, setas y ajenjo de la tierra radiactiva
  yield; drawAlgae(ctx, grid, cam, vw, vh, now); meter.part('plantas del suelo'); yield;                                   // algas en el agua bajita de la orilla
  drawBugs(ctx, grid, cam, vw, vh, now, clock.darkness(), 'ground', thing?.k === 'bug' ? thing.o : null);   // hormigas, saltamontes y mariposas posadas: a ras del suelo
  meter.part('bichos'); yield;
  if (grid.arena) drawSides(ctx, world, grid, cam, vw, vh, clock.alpha);   // el color de cada bando, a los pies
  yield* critterParts(ctx, grid, cam, vw, vh, now, clock.darkness(), 'ground', thing);   // patos en el agua, ranas en la orilla, peces y ondas
  meter.part('animales chicos');
  if (treesDrawn !== -1 && farTodo()) farTrees(map, grid, true);      // sigue con lo que dejó a medias
  else if (now - treesAt > (cam.z < HD_Z ? 400 : 5000) && (treesDrawn !== grid.treeVersion || (cam.z < HD_Z && now - treesAt > 2000))) {
    const b = bushSum(grid); if (treesDrawn !== grid.treeVersion || b !== bushesDrawn) treeLayer = farTrees(map, grid);
    treesDrawn = grid.treeVersion; bushesDrawn = b; treesAt = now;
  }
  if (treeLayer && cam.z < HD_Z) ctx.drawImage(treeLayer, cam.x, cam.y, map.W * TILE * cam.z, map.H * TILE * cam.z);
  drawHivesFar(ctx, grid, cam);
  const roads = settings.routes && village ? routesNow(world, grid, village, clock.tick) : [], above = TILE * cam.z < 36;   // las rutas: de cerca, en el suelo; de lejos, por encima de los árboles, que las taparían
  if (!above) drawRoutes(ctx, roads, cam, vw, vh);
  if (showScent) drawScentLayer(ctx, cam, map.W, map.H, clock.tick, grid.wind ?? windAt(grid, clock.tick), now);   // la bruma de olores (debajo de los animales)
  if (showHeat) drawHeatLayer(ctx, cam, grid, clock.hour, now);           // el mapa por temperatura (debajo de los animales)
  setPicked(thing);
  drawArrows(ctx, grid, cam, vw, vh, clock.now, false);      // las que quedaron clavadas en el suelo
  meter.part('otros'); yield* entityParts(ctx, world, cam, selected, now, grid, clock.alpha); meter.part('grandes, árboles y casas');
  if (above) drawRoutes(ctx, roads, cam, vw, vh);
  if (settings.routes && village && cam.z < HD_Z) drawTravelers(ctx, world, travelers(world, village, true), cam, vw, vh, clock.alpha);
  drawArrows(ctx, grid, cam, vw, vh, clock.now, true);       // las que van volando
  drawMarksFar(ctx, grid, cam, vw, vh);                          // de lejos, un punto de color en cada veta marcada
  if (thing?.k === 'farm' && grid.farm[thing.i]) {                     // el borde del campo elegido, por encima de las plantas
    const top = CROPS[grid.crop?.[thing.i] ?? 0].top ?? 6, st = grid.farm[thing.i], up = st === FARM.RIPE ? top : st === FARM.SOWN ? Math.round(grid.growth[thing.i] * top) : 0, sig = `${grid.farmList.length},${up},${grid.terrVersion}`;
    if (thing.sig !== sig) { thing.sig = sig; thing.w = fieldPatch(grid, fieldTiles(thing.i), up); }
    drawDigPick(ctx, cam, thing.w);
  }
  yield* critterParts(ctx, grid, cam, vw, vh, now, clock.darkness(), 'farm', thing);     // las ranas o bichos que andan por el huerto, sobre las plantas
  setWind(grid.wind ?? windAt(grid, clock.tick));
  if (settings.signs && typeof selected === 'number') drawMind(ctx, world, cam, selected, clock.alpha, clock.tick);   // lo que ve, oye y recuerda el animal elegido (encima de los árboles)
  else if (settings.signs && (thing?.k === 'critter' || (thing?.k === 'bug' && thing.o.mi))) drawCritterMind(ctx, cam, thing.o, clock.tick, clock.isNight);   // lo mismo, de una criatura chica
  meter.part('animales chicos');
  yield;
  drawBugs(ctx, grid, cam, vw, vh, now, clock.darkness(), 'air', thing?.k === 'bug' ? thing.o : null); meter.part('bichos'); yield;
  yield* critterParts(ctx, grid, cam, vw, vh, now, clock.darkness(), 'air', thing); meter.part('animales chicos');      // patos en vuelo, búhos y murciélagos
  if (thing?.k === 'nest' && cam.z >= HD_Z) drawNestPick(ctx, grid, cam, thing);
}
let hadNames = false;                                                      // si el cuadro anterior tenía nombres: hay que borrarlos
const clothOf = e => factionOf(villageById(village, world.get(e, 'Home')?.village ?? 0)).color;
// Lo que va por el aire, el clima, la noche y los carteles: se hace en todos los cuadros. done: además hay un dibujo nuevo abajo.
function paintOver(ctx, vw, vh, now, fx, done) {
  const seen = camKey(), named = settings.names ? namesNow(world, grid, cam, vw, vh, clock.alpha, clothOf) : [], whole = done || named.length > 0 || hadNames || topKey !== seen; topKey = seen; hadNames = named.length > 0;   // los carteles se rehacen también si se movió la cámara, y los nombres puestos siguen a cada uno
  const top = fx || gpuOn ? topCtx : ctx;                             // encima de todo, los carteles
  drawPetals(ctx, grid, cam, vw, vh, now, grid.wind ?? windAt(grid, clock.tick));
  drawParticles(ctx, cam, now); meter.part('otros');
  drawTornadoes(ctx, grid, cam, TILE, vw, vh, now, clock.tick, clock.alpha);
  drawShips(ctx, grid, cam, TILE, vw, vh, now, clock.tick, clock.alpha, thing?.k === 'nave' ? thing.o : null);
  if (grid.flashes?.length) drawFlashes(ctx, grid, cam, TILE, clock.tick);
  if (grid.arena) drawOrders(ctx, vw, vh, now); else drawVoices(ctx, vw, vh, now);
  drawFalling(ctx, grid, cam, TILE, vw, vh, now, clock.now); drawBlasts(ctx, grid, cam, TILE, vw, vh, now); drawPours(ctx, grid, cam, TILE, vw, vh, clock.now);
  drawBeams(ctx, cam, now, vh);
  if (settings.clouds) drawClouds(ctx, cam, now, map.W * TILE, map.H * TILE, map.seed ?? 0, vw, vh);
  drawWeather(ctx, vw, vh, now, grid, cam);
  drawStorm(ctx, grid, cam, TILE, vw, vh, now, clock.tick);
  drawSun(ctx, grid, vw, vh, clock.hour, clock.tick);
  meter.part('clima');
  const dark = clock.darkness();                       // noche: velo azul oscuro
  if (fx) {
    drawFires(ctx, grid, cam, TILE, vw, vh, now, 0, world);
    shaders.render(gpuOn ? gpu.end() : cv, { cam, vw, vh, map, grid, world, sea: params.sea, now, clock });
    if (whole) clearTop();
  } else {
    if (dark > 0) { const moon = moonlight(grid, dark, now, clock.tick); ctx.fillStyle = `rgba(${8 + moon * 20 | 0},${14 + moon * 30 | 0},${40 + moon * 56 | 0},${dark * 0.45 - moon * 0.1})`; ctx.fillRect(0, 0, vw, vh); }
    drawNightLights(ctx, world, cam, TILE, vw, vh, dark, now, clock.tick, [...shipLights(grid), ...alienLights(world, clock.tick), ...dwarfLights(world), ...orcLights(world), ...neanderLights(world), ...elfLights(world), ...fairyLights(grid, now)]);
    if (dark > 0.1) drawLava(ctx, grid, cam, now, vw, vh, dark);     // la lava brilla en la oscuridad
    if (gpuOn) { drawFires(ctx, grid, cam, TILE, vw, vh, now, dark, world); gpu.end(); if (whole) clearTop(); }
  }
  meter.part('mandar a la placa');
  if (!whole) return;                                                // la capa de arriba queda como estaba
  drawGlow(top, grid, cam, TILE, vw, vh, now, dark);                 // las motas de la tierra radiactiva
  drawCritterGlow(top, grid, cam, dark);                             // ojos de búho en la oscuridad
  if (!fx && !gpuOn) drawFires(ctx, grid, cam, TILE, vw, vh, now, dark, world);       // el fuego brilla aunque sea de noche
  drawBolt(top, grid, cam, TILE, vw, vh, now);                       // el rayo: encima de la noche
  if (held?.up) drawHand(top, held.x, held.y - held.rise, landCanvas('handGrip'));
  drawMindPins(top, cam, done);                                                 // los carteles de la mente del elegido: siempre claros, de día o de noche
  if (showScent) { const tb = $('pop')?.getBoundingClientRect(); drawWindBadge(top, grid.wind ?? windAt(grid, clock.tick), tb?.width ? tb.right : vw - 12, tb?.height ? tb.bottom + 8 : 60); }   // el viento, debajo de la tuerca
  if (showHeat) {                                                    // la regla de colores, en el mismo lugar, y los grados donde está el puntero
    const tb = $('pop')?.getBoundingClientRect(), at = infoAt && tileAt(infoAt[0], infoAt[1]);
    drawHeatBadge(top, at && grid.inside(at[0], at[1]) ? degreesAt(grid, at[0], at[1], clock.hour) : null, tb?.width ? tb.right : vw - 12, tb?.height ? tb.bottom + 8 : 60);
  }
  drawTownLabels(top, vw, vh);
  if (named.length) drawNames(top, named, f => (f.c ? thing?.o === f.c : selected === f.e));   // los nombres que puso quien juega
  drawBalance(top, grid, cam, TILE, vw, vh, now, clock.alpha, landCanvas, k => TOOLS.find(t => (t.spawn ?? t.bug) === (k === 'pfish' ? 'fish' : k))?.color);   // la balanza: la onda de luz y los que se deshacen
  if (ghost) syncGhost();
  if ((brushPoint || ghost) && playing && !menu.isOpen) previewBrush(top, vw, vh);
  if (topCtx === top) restTop();
  meter.part('carteles'); meter.part('(de eso, poses nuevas)', poseLoad().spent); if (gpuOn) meter.part('(y copiar dibujos a la placa)', gpu.sent);
}
// Cartel de cada pueblo sobre su centro: corona (la capital), color del reino, nombre y habitantes.
function drawTownLabels(ctx, vw, vh) {
  if (document.body.classList.contains('minimal')) return;
  const t = TILE * cam.z, towns = allVillages(village);
  if (!towns.some(v => v.center)) return;
  ctx.font = '600 13px "Tiny5", sans-serif'; ctx.textBaseline = 'middle';
  for (const v of towns) {
    if (!v.center) continue;
    const f = factionOf(v), mine = isCapital(v) && !v.race, king = mine && v.polity?.k === 'crown', n = popByVillage[v.id ?? 0] ?? (mine ? villagers : 0);
    const x = cam.x + (v.center[0] + 0.5) * t, y = cam.y + (v.center[1] - 2.2) * t - 8;
    if (x < -120 || y < -30 || x > vw + 120 || y > vh + 30) continue;
    const name = tr(f.name), num = String(n), w1 = ctx.measureText(name).width, w2 = ctx.measureText(num).width, pad = 8, star = king ? 20 : 0;
    const w = pad + star + 10 + w1 + 8 + w2 + pad, h = 22, lx = Math.round(x - w / 2), ly = Math.round(y - h / 2);
    ctx.fillStyle = 'rgba(10,9,24,.78)'; ctx.strokeStyle = mine ? 'rgba(245,196,81,.85)' : 'rgba(255,255,255,.25)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(lx, ly, w, h, 6); ctx.fill(); ctx.stroke();
    let cx = lx + pad;
    if (king) { ctx.imageSmoothingEnabled = false; ctx.drawImage(iconCanvas('crown'), cx, Math.round(y - 8), 16, 16); cx += star; }
    ctx.fillStyle = 'rgba(246,240,224,.6)'; ctx.fillRect(cx - 1, y - 5, 10, 10); ctx.fillStyle = f.color; ctx.fillRect(cx, y - 4, 8, 8); cx += 12;
    ctx.fillStyle = '#f6f0e0'; ctx.fillText(name, cx, y + 1); cx += w1 + 8;
    ctx.fillStyle = '#f5c451'; ctx.fillText(num, cx, y + 1);
  }
  ctx.textBaseline = 'alphabetic';
}
const worldAt = (sx, sy) => cam.toWorld(sx, sy).map(v => v / TILE);
const tileAt = (sx, sy) => worldAt(sx, sy).map(Math.floor);

const FARM_TEXT = ['', 'granja por arar', 'tierra arada', 'sembrado', 'trigo maduro'];

// Retrato del aldeano: la cara de su propio cuerpo, ampliada al triple.
const portraits = new Map();
function portraitOf(e) {
  const g = dressed(world, e, world.get(e, 'Genes') ?? {}, grid), sex = world.get(e, 'Sex')?.sex ?? 'F', stage = lifeStage(world, e), crown = crownArt(world, e), helm = !!world.get(e, 'Soldier');
  return portraitBy(e, g, sex, stage, crown, helm, world.get(e, 'Brain')?.mad?.z ? 1 : 0);
}
function portraitBy(e, g, sex, stage, crown, helm, rot) {
  const young = stage === 'young', old = stage === 'old';
  const key = [e, g.color, g.hair, g.skin, g.race, g.lamp, sex, stage, crown, helm].join('|');
  let url = portraits.get(key + rot);
  if (!url) {
    const c = document.createElement('canvas'); c.width = 48; c.height = 48;
    const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    x.drawImage(humanFrame(g, sex, { young, old, crown, helm, seed: (e * 0.6180339) % 1 }), 9, g.race === 'elf' ? (young ? 11 : 3) : g.race === 'orc' ? (young ? 8 : 1) : g.race === 'dwarf' ? (young ? 14 : 9) : g.race === 'neander' ? (young ? 12 : 6) : g.race ? (young ? 9 : 1) : young ? 12 : old ? 6 : 4, 16, 16, 0, 0, 48, 48);
    url = c.toDataURL(); portraits.set(key + rot, url);
  }
  return url;
}
// La cara de alguien del árbol genealógico: el que murió se dibuja con lo que quedó anotado de él.
function kinFace(e, r) {
  if (r.x == null && world.has(e, 'Person') && world.has(e, 'Genes')) return portraitOf(e);
  const has = { Person: r.race ? { race: r.race, tone: r.tone } : {}, Home: r.v != null ? { village: r.v } : null }, col = kinOf(stats).towns[r.v]?.[1];
  return portraitBy(e, dressed({ get: (_, k) => has[k], has: (_, k) => k === 'Carcass' }, e, { color: r.l?.[0], hair: r.l?.[1], skin: r.l?.[2] }, { terrColors: col ? { [r.v]: col } : null }), r.f ? 'F' : 'M', r.st ?? 'adult', r.r === 'gov' || r.race && r.r ? 2 : r.r ? 1 : 0, false, 0);
}
// Árbol familiar: padres arriba, la persona y su pareja al medio, hijos abajo. Cada pariente vivo se puede elegir.
function kin(o, cls = '') {
  if (o == null || !world.has(o, 'Person')) return '';
  const alive = world.has(o, 'Health');
  return `<button class="kin ${cls}${alive ? '' : ' gone'}" ${alive ? `data-id="${o}"` : 'disabled'}><img src="${portraitOf(o)}" alt=""><span data-nolang>${nameOf(world, o)}${alive ? '' : ' †'}</span></button>`;
}
// Lo que hay en una casa, de cualquier raza (world/goods.js).
// Cuánta comida hay en la casa, contra la que quieren tener los que viven ahí (world/pantry.js).
function larderRes(h) { const st = world.get(h, 'Structure'), n = foodIn(world.get(h, 'Inventory')), want = Math.max(6, wanted(world, h, villageById(village, st.village ?? 0))); return res('food', 'Despensa', n / want, '#c69735', n, `la comida guardada en esta casa. Es de los que viven acá: comen de ella antes que del almacén. ${st.owners.length ? `Quieren tener unas ${want}.` : 'Ahora no vive nadie.'}`); }
// La ficha de una vivienda, la misma para todas las razas: estado, cuadritos, inventario, quiénes viven y «Cómo es la casa», siempre en ese orden.
// act: la obra, si la hay; level: [en cuál va, hasta cuál llega], si se puede mejorar; more: el cuadrito propio de algunas (la grasa del iglú, el jardín de la cápsula);
// by: [título, quiénes] la hicieron o la agrandan; parts: [nombre, qué es] de lo que le fueron sumando; note: qué es.
function homeCard(el, e, st, { img, act, level, more, by, parts = [], note }) {
  const face = o => ({ face: portraitOf(o), name: nameOf(world, o) }), H = houseGoods(world, e, villageById(village, st.village ?? 0)), sacked = sackedText(world, e, clock.tick);
  const L = st.owners.filter(o => world.has(o, 'Person')), n = L.length, inside = guestsOf(world, e), home = L.filter(o => inside.includes(o)).length, crew = (by?.[1] ?? []).filter(o => world.has(o, 'Person'));
  const mates = [...L.map(o => ({ e: o, ...face(o), at: world.has(o, 'Health') ? inside.includes(o) ? 'Adentro' : 'Afuera' : 'Murió' })),
    ...inside.filter(o => !L.includes(o)).map(o => (world.has(o, 'Person') ? { e: o, ...face(o), at: 'De visita' } : { e: o, face: animalPic(o), name: displayName(world, o), at: 'Adentro' }))];
  setPanel(el, { img, title: st.name, sub: liveLine(st), act: act || (st.char > 0.06 ? 'Chamuscada' : n ? 'En buen estado' : 'Está vacía'),
    tiles: [res('pals', 'Ocupación', fullness(st), '#8fd45f', n, `cuántos viven acá. Entran ${fits(st)}, pero nadie echa a nadie si son más.`, n === 1 ? 'Habitante' : 'Habitantes'), res('home', 'En casa', n ? home / n : 0, '#7fb2e8', home, 'cuántos de los que viven acá están adentro ahora.'), larderRes(e),
      level || !more ? res('star', 'Nivel', level ? level[0] / level[1] : 1, '#f2c94c', level?.[0] ?? 1, level ? `qué tan buena es la casa. Llega hasta ${level[1]}: cada mejora da más lugar.` : 'qué tan buena es la casa. Estas se hacen de una sola manera.') : null, more],
    bag: houseRow(H), front: houseMates(mates),
    secs: [sec('inventario', 'Inventario', '', (sacked ? row('sword', sacked) : '') + houseSheet(H, face), 'chest'),
      sec('lacasa', 'Cómo es la casa', '', `${note}${row('pals', `${fits(st)}.`, 'Entran:')}${parts.map(([t, x]) => row('home', x, `${t}:`)).join('')}${st.why ? row('home', `${st.why}.`, 'La pusieron acá:') : ''}${crew.length ? `${head(by[0])}<div class="gen">${crew.map(o => kin(o)).join('')}</div>` : ''}`, 'home')] });
}
// La ficha de toda construcción que no es vivienda, la misma para todas: qué pasa ahora, cuadritos, lo que guarda, quiénes están, un botón por tema y «Para qué sirve», siempre en ese orden.
// act: qué pasa ahora (siempre va); store: [nombre, cosas], si guarda algo; folk: [[qué hace, quiénes, si es ahora]], y los de adentro se suman solos (null: ahí no va gente);
// secs: los temas propios; made: [título, quiénes] la hicieron; body: para qué sirve (what: otro nombre para ese botón); why: por qué está en ese lugar.
function placeOf(e, { store, folk = [], secs = [], made, body, what = 'Para qué sirve', why: spot, ...c }) {
  const seen = new Set(), mates = [], add = (at, o, now = true) => { if (o == null || seen.has(o) || !world.has(o, 'Species')) return; seen.add(o); const P = world.has(o, 'Person'); mates.push({ e: o, face: P ? portraitOf(o) : animalPic(o), name: P ? nameOf(world, o) : displayName(world, o), at: world.has(o, 'Health') ? at : 'Murió', now }); };
  if (folk) { for (const [at, L, now] of folk) for (const o of L) add(at, o, now); if (e != null) for (const o of guestsOf(world, e)) add('Adentro', o); }
  const by = (made?.[1] ?? []).filter(o => world.has(o, 'Person')), D = [...secs.filter(Boolean), sec('sirve', what, '', `${points(body ?? '')}${spot ? row('home', `${spot}.`, 'Por qué está acá:') : ''}${by.length ? `${head(made[0])}<div class="gen">${by.map(o => kin(o)).join('')}</div>` : ''}`, 'info')].filter(Boolean);
  return { ...c, body: null, bag: store ? storeRow(...store) : null, front: placeFront(folk && mates, D), secs: [store ? sec('guarda', store[0], '', goodsGrid(store[1]) || row('chest', 'Todavía no hay nada'), 'chest') : null, ...D] };
}
const placeCard = (el, e, c) => setPanel(el, placeOf(e, c));
// Los que están cerca de una construcción sin paredes (el pozo, la plaza, un fuego).
function near(e, r = 3) { const q = world.get(e, 'Position'), out = []; for (const o of world.query('Person', 'Position', 'Health')) { const p = world.get(o, 'Position'); if (Math.abs(p.x - q.x) < r && Math.abs(p.y - q.y) < r) out.push(o); } return out; }
// Lo que cambia entre un edificio de trabajo y otro: qué pasa ahora y sus cuadritos. Lo que gastan y lo que hacen sale del almacén del pueblo.
function workplace(e, st) {
  const v = villageById(village, st.village ?? 0), inv = v?.storage != null ? world.get(v.storage, 'Inventory') : null, have = k => (inv ? countOf(inv, k) : 0), n = guestsOf(world, e).length;
  const of = (icon, name, n, full, color, means) => res(icon, name, n / full, color, n, means), all = (...L) => L.reduce((a, k) => a + have(k), 0), act = n ? `Hay ${n} ${n === 1 ? 'adentro' : 'adentro ahora'}` : 'Ahora no hay nadie', own = c => [...world.query(c, 'Home')].filter(o => (world.get(o, 'Home').village ?? 0) === (st.village ?? 0) && world.has(o, 'Health'));
  if (st.kind === 'lookout') { const up = lookoutAt(world, e); return { act: up != null ? `Vigila ${nameOf(world, up)}` : 'No hay nadie arriba', folk: [['Arriba', up != null ? [up] : []]], tiles: [res('human', 'Arriba', up != null ? 1 : 0, '#8fd45f', up != null ? 'Sí' : 'No', 'si hay alguien mirando desde la torre ahora.'), res('danger', 'Avisos', (st.cries ?? 0) / 10, '#f2a65a', st.cries ?? 0, 'cuántas veces dieron la voz desde acá.')] }; }
  if (st.kind === 'barracks') { const S = own('Soldier').length; return { act, tiles: [of('sword', 'Soldados', S, 10, '#d8743a', 'los que eligieron cuidar este pueblo.'), of('shield', 'Lanzas', have('spear'), 10, '#9aa2ae', 'las que hay guardadas en el almacén.'), insideRes(e)] }; }
  if (st.kind === 'mill') return { act: n ? act : have('wheat') < 3 ? 'Falta trigo para moler' : act, tiles: [of('plant', 'Trigo', have('wheat'), 30, '#e0b84a', 'el que hay en el almacén. Cada vez se muelen 3.'), of('food', 'Pan', have('bread'), 20, '#c69735', 'el que hay hecho en el almacén.'), insideRes(e)] };
  if (st.kind === 'smithy') return { act: n ? act : have('iron') < 1 ? 'Falta hierro para forjar' : act, tiles: [of('rock', 'Hierro', have('iron'), 20, '#c08a6a', 'el que hay en el almacén para forjar.'), of('fire', 'Carbón', have('coal'), 20, '#8a8a9a', 'con carbón, del mismo hierro salen dos herramientas.'), of('dig', 'Útiles', all('axe', 'pick', 'ihoe'), 12, '#9aa2ae', 'las hachas, los picos y las azadas de hierro que hay guardados.')] };
  if (st.kind === 'granary') { const f = inv ? foodIn(inv) : 0, people = popByVillage[st.village ?? 0] ?? villagers; return { act: larderLine(f, people), tiles: [foodRes(f, people), of('plant', 'Trigo', have('wheat'), 30, '#e0b84a', 'el que hay para moler y para el ganado.'), insideRes(e)] }; }
  if (st.kind === 'press') return { act: n ? act : have('olive') < 4 && have('sunseed') < 5 ? 'Faltan aceitunas o girasol para prensar' : act, tiles: [of('fruit', 'Aceitunas', have('olive'), 20, '#8a9a44', 'las que hay en el almacén. Cada vez se prensan 4.'), of('flower', 'Girasol', have('sunseed'), 20, '#e0b452', 'las semillas que hay en el almacén. Cada vez se prensan 5.'), of('drop', 'Aceite', have('oil'), 12, '#e8c44a', 'el que hay hecho en el almacén.')] };
  if (st.kind === 'healer') { const ill = own('Sick').length; return { act: n ? act : ill ? 'Hay enfermos, pero no vinieron' : 'Nadie enfermo', tiles: [of('heal', 'Enfermos', ill, 6, '#e05d5d', 'los del pueblo que están enfermos ahora.'), of('human', 'Sanadores', own('Healer').length, 3, '#8fd45f', 'los que saben curar en este pueblo.'), insideRes(e)] }; }
  if (st.kind === 'well') { const L = near(e, 2); return { act: L.length ? `Hay ${L.length} al lado` : 'Ahora no hay nadie', folk: [['Al lado', L]], tiles: [res('pals', 'Al lado', L.length / 6, '#8fd45f', L.length, 'cuántas personas hay junto al pozo ahora.')] }; }
  if (st.kind === 'dock') { const c = k => [...world.query('Boat')].filter(b => { const bt = world.get(b, 'Boat'); return k.includes(bt.kind) && (bt.village ?? 0) === (st.village ?? 0); }).length, r = c(['raft']), b = c(['boat']), s = c(['cargo', 'whaler']); return { act: r + b + s ? `${r + b + s} ${r + b + s === 1 ? 'barco' : 'barcos'} en el pueblo` : 'Todavía no hay barcos', folk: [['Al lado', near(e, 2)]], tiles: [of('wood', 'Balsas', r, 4, '#b07a45', 'las de troncos, para pescar cerca de la orilla.'), of('fish', 'Botes', b, 4, '#7fb2e8', 'los de vela, que pescan más lejos.'), of('sack', 'Barcos', s, 4, '#d8c23c', 'los de carga y los balleneros.')] }; }
  if (st.kind === 'pile') return { act: 'Lo de acá es del almacén', store: ['Guarda', inv?.items ?? {}], folk: [['Al lado', near(e, 2)]], tiles: [of('wood', 'Madera', have('wood'), 40, '#b07a45', 'la que tiene el pueblo en total.'), of('stone', 'Piedra', have('stone'), 30, '#9aa0a8', 'la que tiene el pueblo en total.')] };
  if (st.kind === 'memorial') return { act: 'En su memoria', folk: null, what: 'Su historia' };
  return { act };
}
const aroundRes = e => { const n = near(e).length; return res('pals', 'Alrededor', n / 8, '#8fd45f', n, 'cuántas personas hay cerca ahora.'); };
const insideRes = (e, name = 'Adentro', means = 'cuántos hay adentro ahora.') => { const n = guestsOf(world, e).length; return res('home', name, n / 6, '#7fb2e8', n, means); };
// La comida de un pueblo, contra lo que come en varios días.
const mealsOf = people => Math.max(8, (people || 1) * 8);
const foodRes = (food, people) => res('food', 'Comida', food / mealsOf(people), '#f2c94c', Math.round(food), 'lo que hay para comer. Se llena cuando alcanza para varios días de todo el pueblo.', 'Comida', food < mealsOf(people) * 0.25);
const larderLine = (food, people) => { const f = food / mealsOf(people); return f >= 1 ? 'Hay comida para varios días' : f >= 0.25 ? 'Hay comida guardada' : food >= 1 ? 'Queda poca comida' : 'No queda comida'; };
// Cuánto va de una obra, para el renglón de arriba.
const workLine = (text, n, all) => `${text} · ${Math.min(all, Math.floor(n))} de ${all} partes`;
const HOUSE_NOTE = { 1: '<p>Paredes de ramas y techo de paja. Se levanta rápido y con poco, para empezar.</p>', 2: '<p>Troncos y tablas: más grande y más firme que la choza.</p>', 3: '<p>Paredes de piedra y techo de tejas. Es la que más gente recibe y la que más aguanta.</p>', '3b': '<p>Ladrillos de barro cocidos en el horno, con techo de tejuelas. Recibe a tantos como la de piedra.</p>' };
// Quiénes viven en un nido, una colmena, una cueva o una madriguera (world/dwellers.js): la misma sección para todos. what: cómo se llaman, uno y varios.
// Primero cuántos hay adentro y cuántos afuera ahora, después quién es cada uno y, si se los puede elegir, un botón para ir a su ficha.
const inOut = F => [F.inn ? `${F.inn} ${F.here ?? 'adentro'}` : '', F.out ? `${F.out} afuera` : ''].filter(Boolean).join(' y ');
const homeCount = (F, what) => [F.n ? `${many(F.n, ...what)}: ${inOut(F)}` : '', F.eggs ? many(F.eggs, 'huevo', 'huevos') : ''].filter(Boolean).join(' · ');
const beingBtn = c => { if (typeof c === 'number') return `<button class="kin" data-id="${c}"><img src="${animalPic(c)}" alt="">${displayName(world, c)}</button>`;
  const id = c.k === 'pfish' ? FISH_ID[c.sp ?? 0] : c.k, name = c.k === 'pfish' ? FISH_SP[c.sp ?? 0].name : c.k === 'spider' ? 'Ver la araña' : c.young ? ({ octopus: 'Pulpito', axolotl: 'Ajolotito', crab: 'Cangrejito', squirrel: 'Ardillita', hedgehog: 'Cría', scorpion: 'Cría', lizard: 'Cría' }[c.k] ?? 'Pichón') : c.sex === 'M' ? 'Macho' : 'Hembra'; return c.e == null ? '' : `<button class="kin" data-being="${c.e}"><img src="${lifeIcon(id) ?? iconHD(id) ?? iconURL(id) ?? ''}" alt="">${name}</button>`; };
function livesSec(F, what, extra = '') {
  if (!F || !(F.n || F.eggs || F.guests.length)) return null;
  const btns = l => (l.length ? `<div class="gen">${l.slice(0, 24).map(beingBtn).join('')}</div>` : '');
  return sec('viven', 'Quiénes viven', homeCount(F, what) || 'Nadie ahora', facts([['pals', F.n, 'viven acá'], ['home', F.inn, `${F.here ?? 'adentro'} ahora`], ['leaf', F.out, 'afuera ahora'], F.eggs ? ['egg', F.eggs, F.eggs === 1 ? 'huevo' : 'huevos'] : null]) + F.rows.map(r => row(r[0], r[2], r[1])).join('') + btns(F.who) + (F.guests.length ? row('watch', 'No viven acá', 'De visita') + btns(F.guests) : '') + extra);
}
function familyTree(e) {
  const f = world.get(e, 'Family'), parents = [f.mother, f.father].map(o => kin(o)).join(''), kids = childrenOf(world, e).map(o => kin(o)).join('');
  return `<div class="tree">${parents ? `<div class="gen"><span class="lbl">Padres</span>${parents}</div>` : ''}
    <div class="gen me">${kin(e, 'self')}${f.partner != null ? `<span class="heart">${ico('heart')}</span>${kin(f.partner)}` : ''}</div>
    ${kids ? `<div class="gen"><span class="lbl">Hijos</span>${kids}</div>` : ''}</div><div><button class="dip" data-kin="${e}">Ver el árbol genealógico</button></div>`;
}
const familySum = e => { const f = world.get(e, 'Family'), n = childrenOf(world, e).length, p = f.partner != null && world.has(f.partner, 'Person') ? f.partner : null; return [p != null ? `En pareja con ${nameOf(world, p)}` : 'Sin pareja', n ? `${n} ${n === 1 ? 'hijo' : 'hijos'}` : 'sin hijos'].join(' · '); };
// Lo que va en cada ficha. Cómo se ve y se pliega: ui/card.js, igual para todos.
// Suma los cuadros a la ficha de una cosa (nido, veta, árbol, edificio).
const withTiles = (c, tiles, secs) => { if (c && tiles) c.tiles = tiles.filter(Boolean); if (c && secs) c.secs = secs; return c; };
// Qué significa cada necesidad, para todos los seres vivos.
const MEANS = {
  hp: 'su vida. Baja con heridas, enfermedades o si pasa mucha hambre o sed; sube de a poco si come y descansa.',
  food: 'qué tan llena tiene la panza. 100% es recién comido; si llega a 0 empieza a perder salud.',
  nrg: 'lo descansado que tiene el cuerpo. Baja al caminar, trabajar y correr. Cuando queda poca se echa un rato, sin dormirse.',
  sleep: 'lleno es despejado; vacío, muerto de sueño. Baja mientras está despierto y solo sube durmiendo.',
  wind: 'cuánto puede correr de un tirón. Se va enseguida y vuelve en un rato. Sin aliento, va al trote.',
  water: 'qué tan bien tomó agua. Cuando baja va a buscar agua; sin agua pierde salud.',
  pals: 'qué tan cerca se siente de los suyos. Si baja, sale a buscar a su grupo y se pone nervioso.',
  fat: 'la grasa que guardó para cuando falte comida o haga frío. Sube cuando come de más y la gasta cuando pasa hambre.',
  clean: 'qué tan limpio anda. Se lava en el pozo o en un lago; sucio, se enferma más fácil.',
  fun: 'cuánto disfruta. Sube con charlas, juegos, fiestas y la taberna; baja de tanto trabajar.',
  warm: 'qué tan abrigado está. En la tierra nevada pasa frío: se calienta junto al fuego o en su casa, y un abrigo le ayuda.' };
const livingTiles = (list, means = MEANS) => list.filter(Boolean).map(t => t.means ? t : ({ ...tileOf(t), ...(t[5] && { num: t[5] }), means: means[t[0]] }));
// Los cuadros que comparten todos los seres vivos: salud, comida, energía y agua, con la palabra que dice cómo está.
const LIFE = {
  hp: (v, ga) => ['hp', 'Salud', v, '#e05d5d', v => v >= 0.85 ? ga('Sano', 'Sana') : v >= 0.5 ? ga('Golpeado', 'Golpeada') : 'Muy mal'],
  food: (v, ga) => ['food', 'Comida', v, '#f2c94c', v => foodWord(v, ga)],
  nrg: (v, ga, asleep, low = 0.3) => ['nrg', 'Energía', v, v < low ? '#9a7ad0' : '#5db3e0', v => restWord(v, ga, low)],
  sleep: (v, ga, asleep) => ['sleep', 'Sueño', v, '#8f8ae0', v => asleep ? ga('Dormido', 'Dormida') : sleepWord(v, ga)],
  wind: n => ['wind', 'Aliento', n.wind ?? 1, '#7ad0c0', v => windWord(v, n.puff)],   // siempre a la vista: un cuadro que aparece y desaparece corre a los demás
  water: (v, ga) => ['water', 'Agua', v, '#4aa0e0', v => waterWord(v, ga)],
  fat: (v, ga) => ['fat', 'Reservas', v, '#e8c070', v => v >= 0.6 ? ga('Gordito', 'Gordita') : v >= 0.35 ? 'Normal' : ga('Flaco', 'Flaca')],
};
// La calma, un cuadrito más: lleno es tranquilo y vacío, muy nervioso. why: por qué está así.
const calmTile = (stress, ga, why = '') => { const v = Math.max(0, Math.min(1, stress)); return { k: 'calma', icon: 'calma', label: 'Calma', v: 1 - v, color: '#a58be0', warn: v >= 0.5, word: calmWord(v, ga), means: `qué tan en calma está. Baja con los nervios.${why ? row('tense', why, 'Ahora:') : ''}${nervesWhy(ga)}` }; };
// Por qué está nervioso un animal, dicho para él o para ella.
const whyTense = (vit, female) => vit?.why && vit.stress > 0.25 ? (female ? vit.why.replace(/^lo /, 'la ').replace('está enfermo', 'está enferma').replace('está solo', 'está sola') : vit.why) : '';
// El ánimo y el cuerpo (estrés, heridas, enfermedades, vejez): igual para todos los animales (ai/vitality.js).
// Los estados de un ser vivo, en etiquetas debajo del nombre: la salud, el ánimo y si duerme (igual para gente, animales y bichos; en el mapa
// no se dibuja nada sobre la cabeza). Un estado nuevo se suma acá: tag(texto, color, stateURL(dibujo)). Si no le pasa nada, dice que está tranquilo.
function stateTags(e, ga, { cold = null, heat = null, asleep = false, venom = 0, rad = false, felt = null, salt = 0, soul = null } = {}) {
  const tick = clock.tick, get = c => e != null ? world.get(e, c) : null, sick = get('Sick'), mood = get('Mood'), g = get('Grief'), v = e != null ? vitalOf(world, e) : null, stress = mood?.stress ?? v?.stress ?? 0, out = [];
  soul ??= get('Brain');
  if (soul?.mad?.z) out.push(tag('Zombie', 'red', stateURL('zombie'))); else if (madOf(soul, tick)) out.push(tag('Fuera de sí', 'red', stateURL('furia'))); else if (calmOf(soul, tick)) out.push(tag('En paz', 'green', cardIcon('calm')));
  if (soul?.morph) out.push(tag('Está mutando', 'red', stateURL('radiacion'))); else if (soul?.mutant) out.push(tag('Mutó por el Mutágeno', '', stateURL('radiacion')));
  if (soul?.mutant && soul.eth?.rage > 0.34 && soul.eth.town != null) out.push(tag('Furioso', 'red', stateURL('furia')));
  if (soul?.zv) out.push(tag(`${ga('Infectado', 'Infectada')}: ${Math.round(soul.zv.sev * 100)}%`, 'red', stateURL('zombie')));
  else if (soul?.zimm && !soul.mad?.z) out.push(tag('Inmune a la infección zombie', 'green', stateURL('tratado')));
  if (soul?.silk) out.push(tag(soul.silk.root ? rootText(soul) : silkText(soul), 'red', stateURL('tratado')));
  if (!soul?.mad?.z && woundOf(soul, tick)) out.push(tag('Mordida abierta', 'red', stateURL('zombie')));
  if (soul?.tox) out.push(tag(`${ga('Enfermo', 'Enferma')} por el Mutágeno: ${Math.round(soul.tox.sev * 100)}%`, 'red', stateURL('mutageno')));
  if (soul?.stain) out.push(tag('Marca del Mutágeno', '', stateURL('mancha')));
  if (sick && sick.kind !== 'zombie' && sick.kind !== 'mutageno') out.push(tag(`${ga('Enfermo', 'Enferma')}: ${sickLabel(sick)}${sick.treatedUntil > tick ? ' · tratado' : ''}`, 'red', stateURL(statesOf(sick, null, tick)[0])));
  if (v?.ill && v.ill.k !== 'mutageno') out.push(tag(`${ga('Enfermo', 'Enferma')}: ${illName(v.ill)} ${Math.round(v.ill.sev * 100)}%`, 'red', stateURL(v.ill.k)));
  if (e != null && luckOf(world, e)) out.push(luckOf(world, e) > 0 ? tag(ga('Bendecido', 'Bendecida'), 'gold', stateURL('suerte')) : tag(ga('Maldito', 'Maldita'), 'red', stateURL('malasuerte')));
  if (e != null && backOf(world, world.get(e, 'Critter') ?? e)) out.push(tag('Volvió de la muerte', 'gold', stateURL('volvio')));
  if (e != null && pestProof(world, e, tick)) out.push(tag('Inmune a la peste', 'green', stateURL('tratado')));
  if (halfLife(soul)) out.push(tag(soul.curse.power > 0 ? 'Media vida' : 'Media vida: se le apaga', 'red', stateURL('herido')));
  if (v?.injury) out.push(tag(ga('Lastimado', 'Lastimada'), 'red', stateURL('herido')));
  if (cold && heatTag(cold)) out.push(tag(heatTag(cold), freezing(cold) ? 'red' : 'blue', stateURL('frio')));
  if (heat && heatTagOf(heat)) out.push(tag(...heatTagOf(heat), stateURL(/calor/.test(heatTagOf(heat)[0]) ? 'calor' : 'frio')));
  if (salt > 0.35) out.push(tag('Con sal en el pelo', 'blue', cardIcon('water')));
  if (venom > 0.5) out.push(tag(ga('Envenenado', 'Envenenada'), 'red', cardIcon('blood')));
  if (soul?.captive) out.push(tag(ga('Prisionero', 'Prisionera'), 'red', stateURL('miedo')));
  if (soul?.down || soul?.borne?.how === 'lay' || soul?.mend) out.push(tag(ga('Malherido', 'Malherida'), 'red', stateURL('herido')));
  if (get('Bruise')) out.push(tag(`${ga('Golpeado', 'Golpeada')}: tiene moretones`, 'red', stateURL('herido')));
  if (soul?.k === 'fairy' && veiled(soul, tick)) out.push(tag('Invisible', 'blue', stateURL('invisible')));
  if (rad) out.push(tag('Secuela de la radiación', '', stateURL('radiacion')));
  if (mood?.break) out.push(tag(`Crisis: ${BREAKS[mood.break.kind].name}`, 'red', stateURL(statesOf(null, mood, tick)[0])));
  else if (stress >= 0.5) out.push(tag(calmWord(stress, ga), 'blue', stateURL('nervioso')));
  if (g) out.push(tag(`De duelo por ${g.of}`, 'blue', stateURL('duelo')));
  if (felt && !(g && felt.k === 'duelo')) out.push(tag(felt.word, felt.color, stateURL(felt.k)));
  if (asleep) out.push(tag(ga('Dormido', 'Dormida'), '', stateURL('Z')));
  return out.length ? out : [tag(ga('Tranquilo', 'Tranquila'), 'green', cardIcon('calm'))];
}
const illName = ill => ILLS[ill.k]?.name ?? 'algo';
// Lo que siente ahora y por qué, con su dibujo: el primer renglón de «Cómo se siente».
const feltRow = f => f ? row(stateURL(f.k), f.why, `${f.word}:`) : '';
function moodSec(e, female, extra = '', felt = null) {
  const ga = (m, f) => female ? f : m;
  const vit = e != null ? vitalOf(world, e) : null, stv = vit?.stress ?? 0;
  const vt = e != null ? vitalText(world, e, clock.tick) : '';
  const sum = [felt ? `${felt.word}: ${felt.why}` : '', vit?.injury ? ga('lastimado', 'lastimada') : '', vit?.ill ? ga('enfermo', 'enferma') : ''].filter(Boolean).join(' · ');
  const html = `${feltRow(felt)}${vit?.injury ? stat('Herida', vit.injury.sev, '#e0a060') : ''}${vit?.ill && vit.ill.k !== 'peste' && vit.ill.k !== 'mutageno' ? stat('Enfermedad', vit.ill.sev, '#c05050') : ''}${vt ? rows(vit?.injury ? cardIcon('blood') : 'info', vt) : ''}${extra}`;
  if (!html) return null;                                              // los nervios no van acá: los dice el cuadrito «Calma» (v743)
  return ['animo', 'Cómo se siente', sum, html, felt ? stateURL(felt.k) : stv >= 0.5 ? 'tense' : 'calm'];
}
// La bendición o la maldición: qué le hace y cómo lo toman los demás (world/bless.js).
function luckSec(x) {
  const L = luckRows(world, grid, x, clock.tick); if (!L.length) return null;
  const v = luckOf(world, x), others = L.at(-1); return sec('suerte', 'Su suerte', `${others[2]} ${others[1]}`, L.map(([ic, t, lab]) => row(ic, t, lab)).join(''), stateURL(v > 0 ? 'suerte' : 'malasuerte'));
}
// La peste: cómo va, qué le hace y cómo la pasa su especie (world/sick-ways.js).
function plagueSec(e, fem) {
  const L = e != null ? plagueRows(world, e, clock.tick, fem) : null; return L ? sec('peste', 'Su enfermedad', L.sum, stat('Peste', vitalOf(world, e).ill.sev, '#c05050') + L.rows.map(([ic, t, lab]) => row(ic, t, lab)).join(''), stateURL('peste')) : null;
}
// El Mutágeno en el que no puede mutar: cómo va, qué chances tiene y por qué (world/mutagen-sick.js).
function toxSec(x, fem) {
  const L = toxRows(world, x, clock.tick, fem); return L ? sec('mutageno', 'Enfermo por el Mutágeno'.replace(/o /, fem ? 'a ' : 'o '), L.sum, stat('Veneno', L.bar, '#c04a9a') + L.rows.map(([ic, t, lab]) => row(ic, t, lab)).join(''), stateURL('mutageno')) : null;
}
// La infección zombie, o el que ya se convirtió (world/zombie.js).
function zombieSec(x, fem) {
  const L = zombieRows(world, x, clock.tick, fem); return L ? sec('zombie', 'Enfermedad zombie', L.sum, (L.bar ? stat(L.bar[0], L.bar[1], '#7a9a4a') : '') + L.rows.map(([ic, t, lab]) => row(ic, t, lab)).join(''), stateURL('zombie')) : null;
}
// El que volvió de la muerte: qué le pasó y quién se alegra, le teme o desconfía (world/risen.js).
function backSec(x, fem) {
  const L = risenRows(world, x, clock.tick, howText, fem); if (!L.length) return null;
  return sec('volvio', 'Volvió de la muerte', L.slice(2).map(r => `${r[2]} ${r[1]}`)[0] ?? `${L[0][2]} ${L[0][1]}`, L.map(([ic, t, lab]) => row(ic, t, lab)).join(''), stateURL('volvio'));
}
const calmWord = (v, ga) => v < 0.25 ? ga('Tranquilo', 'Tranquila') : v < 0.5 ? ga('Algo nervioso', 'Algo nerviosa') : v < 0.75 ? ga('Nervioso', 'Nerviosa') : ga('Muy nervioso', 'Muy nerviosa');
const nervesWhy = ga => `<div class="updown">${row('up', 'sustos, hambre, sed, dolor, frío o soledad', ga('Lo ponen nervioso:', 'La ponen nerviosa:'))}${row('down', 'descansar sin sustos', ga('Lo calma:', 'La calma:'))}</div>`;
// Retrato chico de un animal (su propio arte, recortado), por especie, sexo y color.
const animalPics = new Map();
function animalPic(e) {
  const id = world.get(e, 'Species').id, sex = world.get(e, 'Sex')?.sex ?? 'F', g0 = world.get(e, 'Genes') ?? {}, g = MOLTS.has(id) ? { ...g0, color: coatColor(world, e, g0.color) } : g0, young = lifeStage(world, e) === 'young', q = (e * 0.6180339) % 1, mark = markOf(id, g.mut, world.get(e, 'Health')?.scar, illLook(world.get(e, 'Brain'))), key = `${mark ? `${mark.m}${mark.tuft}${mark.rot}${mark.tox}${e}` : ''}${id}|${sex}|${g.color}|${young}|${Math.floor(q * 64)}`;
  if (!animalPics.has(key)) { try { animalPics.set(key, icon(id, sex, { color: g.color ?? SPECIES[id].colors?.[0] ?? '#a08060' }, young, q, mark)); } catch { animalPics.set(key, icons[id] ?? null); } }
  return animalPics.get(key);
}
// El cuerpo entero para la escena de la ficha: el mismo dibujo del mapa, echado si duerme o si murió.
const wholes = new Map(), tiny = new WeakMap();
const smallOne = c => { if (!tiny.has(c)) { const b = boxOf(c, readPixels(c.getContext('2d'), c.width, c.height).data); tiny.set(c, Math.max(b.w, b.h) <= 20); } return tiny.get(c); };
function wholeOf(e, lie = false) {                                       // lie: muerto, o la gente acostada
  if (wholes.size > 80) wholes.clear();
  const g0 = world.get(e, 'Genes') ?? {}, sex = world.get(e, 'Sex')?.sex ?? 'F', id = world.get(e, 'Species').id, young = lifeStage(world, e) === 'young', q = (e * 0.6180339) % 1;
  try {
    if (world.has(e, 'Person') || world.get(e, 'Brain')?.mad?.was?.human) return humanFrame(dressed(world, e, g0, grid), sex, { young, old: lifeStage(world, e) === 'old', crown: crownArt(world, e), helm: !!world.get(e, 'Soldier'), seed: q, pose: lie ? 'lie' : 'stand', ...(!lie && world.get(e, 'Brain')?.job?.sit && world.get(e, 'Brain').job.act === 'repose' ? { act: 'repose' } : null) });
    const mark = markOf(id, g0.mut, world.get(e, 'Health')?.scar, illLook(world.get(e, 'Brain'))), color = (MOLTS.has(id) ? coatColor(world, e, g0.color) : g0.color) ?? SPECIES[id].colors?.[0];
    const how = lie === true ? 'lie' : restPose(id, world.get(e, 'Brain'), world.get(e, 'Mover'), sex, young) ?? 'stand', key = [id, sex, color, young, how, Math.floor(q * 64), mark ? `${mark.m}${mark.tuft}${mark.rot}${mark.tox}${e}` : ''].join('|');
    if (!wholes.has(key)) {
      const draw = zoom => beastFrame(id, { sex, color, young, q, zoom, zed: mark?.rot === 1, pose: isSnake(id) && how === 'stand' ? 'pose' : how, shrink: (young ? 0.65 : sex === 'F' ? SPECIES[id].fem ?? 1 : 1) * (SPECIES[id].heft ?? SPECIES[id].scale ?? 1) });
      let src = draw(1); if (smallOne(src) && !isSnake(id)) src = draw(id === 'otter' ? 3 : 2);     // los chicos, con su dibujo de más cerca
      wholes.set(key, mark ? marked(src, mark, {}, q) : src);
    }
    const c = wholes.get(key); return isSnake(id) && smallOne(c) ? animalPic(e) : c;
  } catch { return animalPic(e); }
}
// Qué paisaje va en la ficha de lo elegido (ui/card-scene.js). null: una ficha del menú, que no está en ningún lugar.
function stageNow() {
  const t = selected != null ? null : thing, o = t?.o; if (t && ['towns', 'town', 'jobs', 'asks', 'realm', 'topic'].includes(t.k)) return null;
  const e = selected ?? t?.e, p = e != null && world.has(e, 'Position') ? world.get(e, 'Position') : o?.x != null ? o : t?.x != null ? t : t?.i != null ? { x: t.i % grid.w, y: Math.floor(t.i / grid.w) } : null, who = selected ?? o ?? t?.i ?? t?.e;
  const boat = selected != null && world.has(selected, 'Boat'), id = boat || t && t.k !== 'critter' && t.k !== 'bug' ? { octoden: 'octopus', nave: 'eagle' }[t?.k] ?? null : o ? { pfish: 'fish', tadpole: 'nymph' }[o.k] ?? o.k : world.get(selected, 'Species')?.id;
  if (!p) return { who, look: t?.k === 'puente' || boat ? 'bay' : 'meadow', float: false };
  const i = Math.floor(p.y) * grid.w + Math.floor(p.x), lk = lakeAt(grid, i), wet = lk && (lk.sea || grid.lakeWet[i]), bio = BIOMES[grid.map?.bio[i] ?? map.bio[i]]?.id;
  let look = boat || t?.k === 'puente' || t?.k === 'berg' ? 'bay' : landOf(wet && !lk.sea ? 'lake' : bio, id, selected != null && world.has(selected, 'Structure') || world.has(selected, 'Person') || world.has(selected, 'Livestock'));
  if (!boat && t?.k !== 'puente' && look !== 'sky' && !o?.under && onIce(grid, p.x, p.y)) look = 'ice';
  if (look === 'sea' && lk && !lk.sea) look = 'lake'; else if (look === 'lake' && lk?.sea) look = 'sea';
  return { who, look, float: floatsIn(look, id) || (o?.k === 'tadpole' && !changing(o)) || !!o?.k && inItsNest(o) };
}
const townNote = e => { const v = villageById(village, world.get(e, 'Home')?.village ?? 0), rank = world.get(e, 'Leader').rank; return rank === 'king' ? ` del ${realmName(v)}` : rank === 'gov' ? ` de ${factionOf(v).name}` : ''; };
// Qué piensa del rey quien vive en un pueblo descontento.
function kingView(e) {
  const v = village && villageById(village, world.get(e, 'Home')?.village ?? 0);
  if (!v || isCapital(v) || lifeStage(world, e) === 'young' || ((v.loyalty ?? 0.7) >= 0.45 && v.incited == null)) return '';
  return wantsOut(world, village, v, e) ? `Quiere que ${factionOf(v).name} se separe del reino.` : 'Quiere seguir en el reino.';
}
// «Pescadora hábil (34%) · …» (world/skills.js), en barras.
const skillBars = t => split(t).map(q => { const m = /^(.*) \((\d+)%\)$/.exec(q); return m ? stat(m[1], m[2] / 100, '#e7b35a') : row('book', q); }).join('');
// Cosas guardadas o que lleva alguien: dibujo, cuántas y el nombre.
const thingChips = (ks, n) => chips(ks.map(k => [thingIcon(k), `<b>${n(k)}</b> ${ITEM_NAMES[k] ?? k}`]));
function personPanel(el, e) {
  const h = world.get(e, 'Health'), n = world.get(e, 'Needs'), a = world.get(e, 'Age'), fam = world.get(e, 'Family');
  const young = lifeStage(world, e) === 'young', male = world.get(e, 'Sex').sex === 'M';
  const star = isAlien(world, e), rock = isDwarf(world, e), tusk = isOrc(world, e), leaf = isElf(world, e), R = RACES[world.get(e, 'Person').race], who = R ? (young ? R.kid : male ? R.man : R.woman) : male ? (young ? 'Niño' : 'Hombre') : (young ? 'Niña' : 'Mujer'), half = mixWord(world, e), sol = world.get(e, 'Soldier'), mood = world.get(e, 'Mood');
  const ga = (m, f) => male ? m : f, tick = clock.tick, brain = world.get(e, 'Brain'), felt = feltText(brain, !male), chilly = coldFor(world, grid, e) || (n?.warm ?? 1) < 0.98;
  const clan = R ? villageById(village, world.get(e, 'Home')?.village ?? 0) : null;
  const tags = [clan && headOf(world, clan) === e && tag(headTitle(world, clan, e), 'gold', 'star'), clan && captainOf(world, clan) === e && tag(chiefTitle(world, clan, e), 'gold', 'flag'), world.has(e, 'Leader') && tag(`${cap(rankLabel(world, e))}${townNote(e)}`, 'gold', crownArt(world, e) === 1 ? 'crown' : 'star'), brain.crest && tag(ga('Rey', 'Reina'), 'gold', 'crown'), sol && tag(rankOf(sol), '', 'sword'), sol && watchName(world, e) && tag(watchName(world, e), '', cardIcon('watch')),
    world.has(e, 'Pregnancy') && tag('Embarazada', 'pink', stateURL('cria')), world.has(e, 'Healer') && tag(ga('Sanador', 'Sanadora'), 'green', 'heal'),
    ...titlesOf(world, e).slice(0, 2).map(k => tag(titleName(world, e, k), TITLES[k].shame ? 'red' : 'gold', cardIcon(TITLES[k].icon))),
    ...stateTags(e, ga, { asleep: brain.asleep, felt })];
  const inv = world.get(e, 'Inventory'), hut = world.get(e, 'Home')?.hut, home = hut != null && world.has(hut, 'Structure') ? world.get(hut, 'Structure').name : village && world.get(village.storage, 'Structure')?.kind === 'stash' ? 'la intemperie' : 'el campamento';
  const stress = mood?.stress ?? 0, because = stressText(mood);
  const say = voiceThought(world, { e }, tick) || waveThought(world, grid, e, tick, !male) || shipThought(world, grid, e, tick, !male) || risenThought(world, e, tick, !male) || dragonMindThought(world, e, tick) || bigfootMindThought(world, e, tick, !male) || curseThought(world, e, tick) || uniMindThought(world, e, tick) || fairyMindThought(world, e, tick) || luckThought(world, e, tick, !male) || thoughtP(world, e, tick), plan = planText(brain, tick), wants = clan ? brainWants(brain).replace('entrenando en el cuartel', 'entrenando con su arma') : brainWants(brain), leave = [tieText(world, e, village), aloneText(world, e, village), refugeText(world, e, village), leaveText(world, e, tick)].filter(Boolean).join(' '), crown = kingView(e), learnt = lessonsText(brain, tick), mem = memorySummary(brain, tick), smell = smellText(brain, world.get(e, 'Position').x, world.get(e, 'Position').y, tick), sight = Math.round(sightOf(world, e));
  const beasts = kithText(world, e, tick), aim = aimRows(world, e, tick), pasts = lifeRowsOf(world, e, tick), bonds = bondsText(world, e, nameOf), skills = skillsText(world, e), known = [humanMindText(world, e, tick), petPersonText(world, e), iceKnowText(world, e)].filter(Boolean).join(' '), drift = [waysText(brain, !male, tick), driftText(brain, !male)].filter(Boolean).join('; '), dream = dreamText(world, e), days = t => Math.floor(t / TICKS_PER_DAY);
  const curse = curseRows(world, e, tick), gov = ideaText(world, e), stuff = ownRows(world, e, tick), creed = creedRows(world, e, tick); creed.rows.push(...worshipPerson(world, e, tick));
  humanTasteText(brain);                                               // le arma los gustos la primera vez
  const noEat = k => refuses({ race: world.get(e, 'Person').race }, k);   // elfos y extraterrestres: ninguna carne
  const foods = foodMenu([], brain?.taste, {}, k => cap(ITEM_NAMES[k] ?? k), k => !!ITEM_NAMES[k] && !noEat(k)), meatFav = noEat('meat') ? null : favMeat(brain);
  const B = carriedBy(world, e), worn = wornBy(world, e), mine = purse(world, villageById(village, world.get(e, 'Home')?.village ?? 0), e), kept = stuff?.rows.filter(q => q[2] === 'Suyo en el almacén:' && q[1] !== 'nada');
  setPanel(el, {
    being: true, face: true, bag: bagRow(B, worn), top: voiceTop({ e }), img: portraitOf(e), whole: wholeOf(e, brain.asleep || ['Loaf', 'Convalesce'].includes(brain.job?.type) || !!brain.resting && !brain.job?.sit && !world.get(e, 'Mover')?.path.length), title: `<span data-nolang>${displayName(world, e)}</span>`, pen: 'Cambiarle el nombre', sub: `${half ? `${young ? ga('Niño', 'Niña') : ga('Hombre', 'Mujer')} ${half}` : who} · ${daysOld(a.ticks)} · generación ${fam.generation}`, tags,
    act: `${taskName(world, e) ? `<b>${taskName(world, e)}</b> · ` : ''}${brain.label}`,
    tiles: livingTiles([LIFE.hp(h.hp / h.max, ga), LIFE.food(n.hunger, ga), LIFE.nrg(n.energy, ga), LIFE.sleep(n.sleep ?? 1, ga, brain.asleep), LIFE.wind(n), LIFE.water(n.thirst ?? 1, ga),
      ['clean', 'Higiene', n.clean ?? 1, '#8ad0c8', v => v >= 0.7 ? ga('Limpio', 'Limpia') : v >= 0.45 ? 'Con polvo' : ga('Sucio', 'Sucia')],
      ['fun', 'Diversión', n.fun ?? 1, '#f29ac0', v => v >= 0.7 ? ga('Contento', 'Contenta') : v >= 0.45 ? 'Normal' : ga('Aburrido', 'Aburrida')],
      ['warm', 'Calor', n.warm ?? 1, (n.warm ?? 1) < 0.35 ? '#7ab0ff' : '#f2a65a', v => v >= 0.7 ? ga('Abrigado', 'Abrigada') : v >= 0.45 ? 'Con frío' : ga('Helado', 'Helada')],
      lifeTile('human', e, a.ticks, a.max, ga, { young }),
      calmTile(stress, ga, because && because !== 'Tranquilo' ? because.replace(/^Le estresa: /, '') : '')]),
    secs: [
      felt ? sec('animo', 'Cómo se siente', `${felt.word}: ${felt.why}`, feltRow(felt), stateURL(felt.k)) : null,   // lo que le falta y los nervios los dicen los cuadritos
      thinkSec({ say, plan, wants, learnt, more: [leave, crown].filter(Boolean).map(t => rows('crown', t)).join('') + voiceRows({ e }) }),
      backSec(e, !male), luckSec(e),
      sec('familia', 'Su familia', familySum(e), familyTree(e)),
      sec('grupo', 'Sus amigos', bonds, (clan ? row('star', followText(world, clan, e)) : '') + split(bonds ?? '').map(t => { const m = /^(Amigos:|Se lleva mal con) (.*)$/.exec(t); return m ? row(m[1] === 'Amigos:' ? 'heart' : 'tense', m[2], m[1]) : row('pals', t); }).join('')),
      star ? sec('luz', 'La luz de sus antenas', cap(lampText(world, e)), row('star', cap(lampText(world, e)), 'Ahora')) : null,
      star ? sec('notas', 'Lo que anotó', brain.notes?.length ? `${brain.notes.at(-1).name}: ${brain.notes.at(-1).did}` : 'Todavía nada', (brain.notes ?? []).slice(-6).reverse().map(q => row('book', q.did, `${q.name}${q.by ? ` (se lo contó ${q.by})` : ''}:`)).join('') || row('book', 'Todavía no miró a nadie')) : null,
      clan ? mindSec(world, clan, e) : null,
      rock ? sec('obras', 'Sus obras', dwarfWorks(e).length ? few(dwarfWorks(e).map(q => `«${q.name}»`)) : 'Todavía ninguna con nombre', dwarfWorks(e).slice(-6).reverse().map(q => row('star', FINE[q.fine], `${PIECES[q.what]} «${q.name}»:`)).join('') || row('star', 'Para forjar una hace falta hierro de sobra y la fragua prendida')) : null,
      leaf ? sec('arbol', 'Su árbol', brain.myTree != null && treeLives(grid, brain.myTree, clock.tick) ? (grid.tree[brain.myTree] ? 'De pie' : 'Todavía es un brote') : brain.lostTree ? 'Lo perdió' : 'Todavía no lo plantó', row('life', brain.myTree != null ? `Lo plantó el día ${brain.treeDay}. Va a sentarse al lado cuando necesita calma` : brain.lostTree ? 'Va a plantar otro cuando junte una semilla' : 'Cada elfo planta uno, y es el suyo para toda la vida')) : null,
      leaf ? sec('curo', 'A quién curó', brain.cured?.length ? few(brain.cured.slice(-4).reverse().map(q => q.n)) : 'Todavía a nadie', (brain.cured ?? []).slice(-8).reverse().map(q => row('heal', q.n, `Día ${q.day}`)).join('') || row('heal', 'Sale a buscar al que está lastimado, con hierbas del huerto')) : null,
      aim ? sec('meta', 'Lo que quiere lograr', aim.sum, aim.rows.map(([ic, t, d]) => row(ic, t, d)).join('')) : null,
      creed ? sec('fe', 'En qué cree', creed.sum, creed.rows.map(([ic, t, d]) => row(ic, t, d)).join(''), 'star') : null,
      gov ? sec('gobierno', 'Cómo cree que hay que gobernarse', gov.sum, row(gov.icon, gov.text), 'crown') : null,
      stuff ? sec('suyo', 'Lo suyo', stuff.sum, stuff.rows.map(([ic, t, d]) => row(ic, t, d)).join(''), 'sack') : null,
      pasts.length || beasts ? sec('recuerda', 'Lo que no se olvida', cap((pasts[0]?.[1] ?? beasts).split('. ')[0]), pasts.map(([d, t, good]) => row(good ? 'heart' : 'book', t, `${d}:`)).join('') + rows('pals', beasts)) : null,   // y los animales que reconoce (ai/kith.js)
      brain.was ? sec('antes', 'Lo que era antes', brain.was.from === 'monkey' ? 'Un mono' : 'Una persona', row('star', brain.was.from === 'monkey' ? 'Vivía en los árboles, con su tropa. Con el Reloj vuelve a ser ese mono' : 'Tenía otra vida en otro pueblo. Con el Reloj vuelve a ser quien era')) : null,
      tusk ? sec('trofeos', 'Sus trofeos', few(orcWon(e).slice(-4).reverse().map(t => t.beast)) || 'Todavía ninguno', orcWon(e).slice(-8).reverse().map(t => row('skull', `día ${t.day}`, `${cap(t.beast)}:`)).join('') + row('sword', honor(orcCamp(e), e) > 12 ? 'Todo el campamento le tiene respeto' : 'Cada trofeo le suma respeto para el día que pelee por mandar')) : null,
      foods.list.length ? sec('come', 'Qué come', foods.fav ? `Lo que más le gusta: ${ITEM_NAMES[foods.fav]}` : few(foods.list.map(f => f[1])), (meatFav && meatFav !== foods.fav ? row(thingIcon(meatFav), ITEM_NAMES[meatFav].replace('carne de', 'la de'), 'De las carnes, prefiere') : '') + foodGroups(foods.list) + row('chest', 'Come lo que hay en el almacén, y busca primero lo que le gusta'), foods.fav ? thingIcon(foods.fav) : undefined) : null,
      sec('como', 'Cómo es', `${cap(temperLabel(world, e))}`, `${ownWayText(world, e) ? row('star', ownWayText(world, e)) : ''}${poles(mindOf(world, e), ga)}${dream ? head('Lo que quiere') + rows('star', dream) : ''}${driftRows(drift)}`, 'star'),
      newsSec(e), curse ? sec('mediavida', 'La maldición del unicornio', curse.sum, curse.rows.map(([ic, t, d]) => row(ic, t, d)).join(''), curse.icon) : null, fameSec(e, ga), mettleSec(e, !male), organSec('human', e),
      sec('sabe', 'Qué sabe hacer', skills ? few(split(skills).map((t, i) => { const q = t.replace(/ \(\d+%\)/, ''); return i ? q.toLowerCase() : q; })) : known && split(known)[0], `${skillBars(skills)}${rows('book', known)}`),
      sol ? sec('soldado', clan ? cap(warriorWord(world, e, clan)) : 'Soldado', `${rankOf(sol)} · ${sol.weapon ? WEAPONS[sol.weapon].name : 'sin arma'}${sol.shield > 0 || (clan && brain.gear?.k === 'escudo') ? ' y escudo' : ''}`, (sol.why ? row('heart', sol.why, 'Se decidió porque') : '') + (clan ? chiefRows : armyRows)(world, villageById(village, world.get(e, 'Home')?.village ?? 0), e, clock.tick).map(([k, t]) => row('pals', t, `${k}:`)).join('') + facts([['sword', cap(sol.weapon ? WEAPONS[sol.weapon].name : 'ninguna'), 'arma'], ['danger', attackOf(sol), 'ataque'], ['shield', clan && brain.gear?.k === 'escudo' ? `${Math.max(1, Math.round(brain.gear.left / 110 * 100))}%` : shieldLeft(sol), 'escudo'], ...(sol.weapon === 'ballesta' ? [['axe', sol.bolts ?? 0, 'virotes']] : []), ['star', sol.xp, 'experiencia'], ['meat', sol.kills, 'fieras']])) : null,
      sensesSec({ sight, front: true, night: clock.isNight, ear: Math.round(hearRange(world, e)), nose: NOSE.human, mem, extra: smell ? head('Ahora huele') + rows('nose', smell) : '', map: mapList(brain, world.get(e, 'Position'), 'human') }),
      sec('bolsa', 'Lo que lleva', '', bagSheet(B, worn, mine, kept)),
      sec('casa', 'Su casa', `Vive en ${home}`, `${row('home', home, 'Vive en')}`),
      sec('vida', 'Su vida', `${days(a.ticks)} de ${days(a.max)} días`, lifeRows('human', e, a.ticks, a.max)),
    ],
  });
}
// Lo que hacen crecer los elfos (world/elf-folk.js).
const CANOPY = [['Las casas de arriba', 'se sube por una escalera de ramas que gira alrededor del tronco'], ['Los puentes vivos', 'raíces cruzadas de un árbol al otro: cada año aguantan más'], ['La savia que alumbra', 'de noche el bosque tiene su propia luz']];
// La torre, la defensa, el taller y el mercado de las otras razas (world/race-town.js).
const BRIDGE_NOTE = { dwarf: 'Bloques trabados entre sí. Un arco de piedra se sostiene por su propio peso: hay puentes romanos que llevan 2.000 años en pie.', orc: 'Troncos atados con soga, sin un solo clavo. Si se afloja, se vuelve a atar.', elf: 'Está vivo. En Meghalaya, en la India, la gente guía raíces de una orilla a la otra, y cada año aguantan más.', alien: 'Arena de la orilla, derretida con luz. Es vidrio, pero no resbala.' };
const TOWN_NOTE = {
  lookout: { dwarf: 'Una torre de piedra con almenas.', orc: 'Cuatro palos, una plataforma y un techo de cueros.', elf: 'Un árbol vivo con un nido trenzado arriba.', alien: 'Una columna de tierra derretida con un ojo de vidrio.' },
  guard: { dwarf: 'Un muro bajo lleno de rocas, con una compuerta. Cuando se arrima una fiera, se sueltan y salen rodando.', orc: 'Palos con la punta quemada, mirando para afuera. La fiera que se arrima se pincha y se va.', elf: 'Una maraña de ramas con espinas. Casi no lastima: frena.', alien: 'Dos postes con una cortina de luz. Encandila a la fiera, y no la lastima.' },
  shop: { orc: 'Acá estiran los cueros y cada uno se hace su escudo. Para la mitad de los golpes que ve venir, hasta que se rompe.', elf: 'Un telar que crece solo: da hebras nuevas cada día. Cada uno se teje ahí una cesta, y con ella carga el doble.', alien: 'Un horno donde soplan vidrio. Cada uno se hace una esfera grande, y con ella trae el doble de agua por viaje.' },
  market: { dwarf: 'Una losa pulida sobre un muro.', orc: 'Un mostrador de troncos forrado en cueros, entre dos costillas enormes.', elf: 'Una rodaja viva, con las raíces todavía en la tierra.', alien: 'Un disco de tierra derretida con el borde de luz.' },
};
const FILL_WITH = { dwarf: 'con piedra', orc: 'con madera', elf: 'guiándole las ramas', alien: 'con su luz' };
function raceTownCard(el, e, st) {
  const r = raceOf(st), v = villageById(village, st.village ?? 0), img = townIcon(r + { lookout: 'Tower', guard: 'Guard', shop: 'Shop', market: 'Market' }[st.kind]), by = (st.by ?? []).filter(o => world.has(o, 'Person')), made = [r === 'elf' ? 'Lo hicieron crecer' : 'Lo hicieron', by], note = `<p>${TOWN_NOTE[st.kind][r]}</p>`;
  if (st.kind === 'lookout') { const up = lookoutAt(world, e), top = up != null && world.get(up, 'Brain').job.up >= 1; placeCard(el, e, { img, title: st.name, act: up == null ? 'No hay nadie arriba' : top ? `Mira desde arriba ${nameOf(world, up)}` : `Está subiendo o bajando ${nameOf(world, up)}`, tiles: [res('human', 'Arriba', top ? 1 : 0, '#8fd45f', top ? 'Sí' : 'No', 'si hay alguien mirando desde la torre ahora.'), res('danger', 'Avisos', (st.cries ?? 0) / 10, '#f2a65a', st.cries ?? 0, 'cuántas veces dieron la voz desde acá.')], folk: [[top ? 'Mira desde arriba' : 'En la escalera', up != null ? [up] : []]], made, body: `${note}<p>Sube el que quiere, por turnos. Desde arriba se ve el doble de lejos: si se acerca una fiera o un zombie, avisa, y cada uno decide qué hace.</p>` }); }
  else if (st.kind === 'guard') { const n = Math.floor(st.n ?? 0), who = [...world.query('Person', 'Brain')].filter(o => { const j = world.get(o, 'Brain').job; return j?.type === 'Ward' && j.on === e; }); placeCard(el, e, { img, title: st.name, act: who.length ? `La está arreglando ${nameOf(world, who[0])}` : n >= LOADS ? 'Lista' : n ? 'Le falta una mano' : 'Gastada: así no frena a nadie', tiles: [res('shield', 'Cargas', n / LOADS, '#8fd45f', `${n} de ${LOADS}`, `cuántas veces puede espantar a una fiera antes de que haya que arreglarla ${FILL_WITH[r]}.`), res('danger', 'Frenó', (st.stops ?? 0) / 10, '#f2a65a', st.stops ?? 0, 'a cuántas fieras y zombies paró desde que está.')], folk: [['La arregla', who]], made, body: `${note}<p>No mata a nadie. A un zombie no lo espanta, pero lo deja parado un rato.</p>` }); }
  else if (st.kind === 'shop') { const who = [...world.query('Person', 'Brain')].filter(o => { const j = world.get(o, 'Brain').job; return j?.type === 'Workbench' && j.on === e && j.act; }); placeCard(el, e, { img, title: st.name, act: who.length ? `Trabaja ${nameOf(world, who[0])}` : 'No hay nadie trabajando', tiles: [res('star', 'Hechos', (st.made ?? 0) / 10, '#f2c94c', st.made ?? 0, 'cuántas cosas salieron de este taller.'), r === 'elf' ? res('life', 'Hebras', (st.n ?? 0) / 4, '#8fd45f', Math.floor(st.n ?? 0), 'las que ya crecieron. Cada cesta gasta una.') : null].filter(Boolean), folk: [['Trabaja', who]], made, body: note }); }
  else { const items = onCounter(world, e), L = Object.keys(items).filter(k => items[k] > 0).sort((a, b) => items[b] - items[a]), n = L.reduce((a, k) => a + items[k], 0), who = keeperIn(world, e); placeCard(el, e, { img, title: st.name, act: who != null ? `Atiende ${nameOf(world, who)}` : 'No hay nadie atendiendo', tiles: [res('human', 'Atiende', who != null ? 1 : 0, '#8fd45f', who != null ? 'Sí' : 'No', 'si hay alguien detrás del mostrador ahora.'), res('sack', 'Ofrece', n / 12, '#e0b452', n, 'cuántas cosas hay sobre el mostrador. Son de verdad: salen de la despensa y vuelven ahí al cerrar.'), res('star', 'Se llevaron', (st.deals ?? 0) / 10, '#f2a65a', st.deals ?? 0, 'cuántas veces alguien se llevó algo de acá.')], store: ['Ofrece', items], folk: [['Atiende', who != null ? [who] : []]], made, body: `${note}<p>De día uno trae lo que sobra y lo ofrece. Los demás pasan a charlar, y si hay algo rico se lo comen ahí mismo.</p>` }); }
}
function elfCard(el, e, st) {
  const v = villageById(village, st.village ?? 0), people = popByVillage[st.village ?? 0] ?? villagers, U = st.up, old = v ? headOf(world, v) : null, who = (st.by ?? []).filter(o => world.has(o, 'Person'));
  const made = ['Lo cuidaron', who], wet = x => res('drop', 'Agua', Math.min(1, (x ?? 0) / 0.42), '#5fb4e8', null, 'la que le queda a la tierra. Sin agua no crece.');
  const grew = U ? (wantsHands(st) ? 'Espera que alguien le guíe las ramas' : U.wet > 0 ? SPROUTS[U.of].label : 'Tiene sed') : '';
  if (st.kind === 'work') placeCard(el, e, { img: townIcon('elfHalf'), title: st.name, act: !st.seed ? 'Falta plantar la semilla' : wantsHands(st) ? 'Espera que alguien le guíe las ramas' : st.wet > 0 ? 'Creciendo' : 'Tiene sed', tiles: [res('life', 'Creció', st.g, '#8fd45f', null, 'cuánto le falta para estar lista.'), wet(st.wet)], folk: [['La cuida', who]], what: 'Cómo se hace', body: '<p>Nadie la construye: crece sola mientras tenga agua. Cada tanto hay que cruzarle las ramas a mano para que tome su forma.</p>' });
  else if (st.kind === 'hut') {
    homeCard(el, e, st, { img: townIcon(st.grove > 2 ? 'elfSacred' : st.grove ? 'elfCanopy' : (st.level ?? 1) > 1 ? 'elfHigh' : 'elfHome'), act: U ? `${grew} · ${Math.round(Math.min(1, U.g) * 100)}%` : '', level: [st.grove ? 2 + st.grove : st.level ?? 1, 5], by: ['Lo cuidaron', who], parts: CANOPY.slice(0, st.grove ?? 0),
      note: st.grove ? '<p>Un árbol enorme con casas en la copa. En Meghalaya, en la India, la gente guía raíces vivas de una orilla a la otra hasta que se vuelven un puente.</p>' : '<p>Es un árbol de verdad, con las ramas trenzadas alrededor de un hueco. Sigue vivo, y el techo son sus propias hojas.</p>' });
  } else if (st.kind === 'herbs') placeCard(el, e, { img: townIcon('elfHerbs'), title: st.name, act: (st.n ?? 0) >= 1 ? 'Hay hierbas para cortar' : st.wet > 0 ? 'Creciendo' : 'Tiene sed', tiles: [res('heal', 'Hierbas', (st.n ?? 0) / HERBS, '#8fd45f', Math.floor(st.n ?? 0), 'las que ya se pueden cortar. Cada cura gasta una.'), wet(st.wet)], secs: [sec('curo', 'A cuántos curaron', String(v?.cures ?? 0), (v?.deeds ?? []).filter(q => q.k === 'heal').slice(-8).reverse().map(q => row('heal', `${q.who} curó a ${q.what}`, `Día ${q.day}`)).join('') || row('calm', 'Todavía a nadie'))], folk: [['Al lado', near(e, 1.8)]], made, body: '<p>Con estas hierbas curan al que encuentren lastimado: de los suyos, de otro pueblo o del monte. El animal que curaron no los caza.</p>' });
  else if (st.kind === 'spring') placeCard(el, e, { img: townIcon('elfSpring'), title: st.name, act: st.n >= 1 ? 'Tiene agua' : 'Juntando rocío', tiles: [res('drop', 'Agua', (st.n ?? 0) / SPRING, '#5fb4e8', Math.floor(st.n ?? 0), 'los viajes de agua que se pueden sacar. Se llena con la niebla y la lluvia.')], folk: [['Al lado', near(e, 1.8)]], made, body: '<p>Las ramas finas atrapan las gotas de la niebla, como una telaraña, y el agua baja sola hasta el hueco. Las secuoyas también toman agua así.</p>' });
  else if (st.kind === 'glade') placeCard(el, e, { img: townIcon('elfGlade'), title: st.name, act: st.lead != null && world.has(st.lead, 'Person') ? `Canta ${nameOf(world, st.lead)}` : 'De noche bailan acá', tiles: [aroundRes(e)], folk: [['Canta', st.lead != null ? [st.lead] : []], ['Alrededor', near(e)]], made, secs: [st.song ? sec('cuentan', 'Lo último que cantaron', cap(st.song), row('book', cap(st.song))) : null], body: '<p>Un círculo de hongos y pasto corto. De noche uno canta lo que pasó en el bosque o enseña algo, y los demás giran alrededor. Ahí eligen a quién seguir.</p>' });
  else {
    const inv = world.get(e, 'Inventory'), food = foodIn(inv), g = st.g ?? 1;
    placeCard(el, e, { img: townIcon('elfHeart'), title: st.name, sub: `Comen de acá ${people} ${people === 1 ? 'persona' : 'personas'}`, act: g >= 1 ? 'En flor' : 'Todavía está creciendo',
      tiles: [foodRes(food, people), res('life', 'Creció', g, '#8fd45f', null, 'tarda unos días en llegar a su altura.')],
      store: ['Guarda', inv.items], folk: [['Los guía', old != null ? [old] : [], false], ['Al lado', near(e, 2)]], secs: [sec('bosque', 'Lo que hicieron por el bosque', `${v?.planted ?? 0} árboles plantados`, row('life', `Árboles propios que plantaron: ${v?.planted ?? 0}`) + row('life', `Tocones que hicieron brotar: ${v?.sprouted ?? 0}`) + row('heal', `Lastimados que curaron: ${v?.cures ?? 0}`)), null],
      body: '<p>Lo trajeron de semilla. En el hueco del tronco guardan lo que juntan, y alrededor crece todo lo demás.</p>' });
  }
}
// La primera obra de una raza que recién llega, a medio hacer (world/race-start.js).
const FIRST_NOTE = {
  neander: 'Llegaron con cueros, leña y poco más. Ponen piedras en ronda, frotan dos palos y soplan la chispa: cuando prenda, ese fuego es su casa.',
  orc: 'Llegaron a pie, con su carga. Con madera tallan el tótem: cuando esté parado, empieza el campamento.', dwarf: 'Llegaron con sus picos y sus setas. Cavan con las manos y después sostienen la boca del túnel con puntales de madera.',
  human: 'Acá dejaron su carga y acá se juntan. Con 8 de madera arman el campamento y encienden la primera fogata.',
  elf: 'Llegaron con una semilla y un poco de agua. La plantan y la riegan hasta que prenda: de ahí sale el árbol madre.', alien: 'Llegaron con hongos de luz y una esfera de agua. Derriten la tierra con luz y le dan forma de a poco, hasta cerrar la cápsula.',
};
function startCard(el, e, st, v) {
  const r = v.race ?? 'human', n = v.race ? firstDone(st) : Math.min(8, countOf(world.get(e, 'Inventory'), 'wood')), all = v.race ? FIRST_WORK[r].parts : 8, who = (st.rise?.by ?? []).filter(o => world.has(o, 'Person')), inv = world.get(e, 'Inventory');
  placeCard(el, e, { img: townIcon(st.rise ? 'start_' + r : 'pack_' + r), title: st.name, act: v.kit ? 'La carga todavía viene en camino' : !v.race ? `${n} de ${all} de madera para el campamento` : st.rise ? `${n} de ${all} partes hechas` : 'Todavía no empezaron', tiles: [res('build', 'Obra', n / all, '#c9a06a', null, 'cuánto falta para terminarla.')],
    store: ['Guarda', inv.items], folk: [['Trabaja', who]], body: `<p>${FIRST_NOTE[r]}</p>` });
}
// Lo que arman los neandertales (world/neander-folk.js).
function neaCard(el, e, st) {
  const v = villageById(village, st.village ?? 0), people = popByVillage[st.village ?? 0] ?? 0, tell = st.by?.filter(o => world.has(o, 'Person')) ?? [];
  if (st.kind === 'work') {
    const all = neaParts(st.of); placeCard(el, e, { img: townIcon('neaHalf'), title: st.name, act: `${st.parts} de ${all} partes puestas`, tiles: [res('build', 'Obra', st.parts / all, '#c9a06a', null, 'cuánto falta para terminarlo.')],
      folk: [['Trabaja', tell]], what: 'Cómo se hace', body: '<p>Las ramas salen de los árboles y los cueros de lo que cazan. Abajo va piedra, para que no lo levante el viento.</p>' });
  } else if (st.kind === 'hut') {
    homeCard(el, e, st, { img: townIcon('neaShelter'), note: '<p>Ramas dobladas y cueros, sujetos con piedras y huesos. Duermen todos juntos, que da calor.</p>' });
  } else {
    const inv = world.get(e, 'Inventory'), food = foodIn(inv), by = st.until > clock.tick && world.has(st.teller, 'Person') ? st.teller : null, n = Math.floor(st.meat ?? 0);
    placeCard(el, e, { img: townIcon('neaHearth'), title: st.name, sub: `Comen de acá ${people} ${people === 1 ? 'neandertal' : 'neandertales'}`, act: by != null ? `${nameOf(world, by)} cuenta ${st.tale}` : st.lit ? 'Prendido' : 'Apagado',
      tiles: [foodRes(food, people), res('fire', 'Asada', n / 6, '#d8743a', n, 'la carne lista. Primero comen los chicos, los viejos y los lastimados.')],
      store: ['Guarda', inv.items], folk: [['Cuenta', by != null ? [by] : []], ['Alrededor', near(e)]], secs: [cutsSec(st), st.tale ? sec('cuentan', 'Lo último que contaron', st.tale, row('book', st.tale)) : null], body: '<p>Todo pasa alrededor de este fuego: asan, tallan sus lanzas, cuidan a los suyos y cuentan lo que vieron.</p>' });
  }
}
// De qué animal es lo que se asa o se ahúma (entities/meat.js).
function cutsSec(st, title = 'De qué es la carne') { const C = st.cuts ?? {}, L = Object.keys(C).filter(k => C[k] >= 1); return L.length ? sec('carnes', title, few(L.map(k => ITEM_NAMES[k])), chips(L.map(k => [thingIcon(k), `<b>${Math.floor(C[k])}</b> ${ITEM_NAMES[k]}`])), thingIcon(mainMeat(C))) : null; }
// Lo que arman los orcos (world/orc-folk.js).
const orcCamp = e => villageById(village, world.get(e, 'Home')?.village ?? 0), orcWon = e => (orcCamp(e)?.trophies ?? []).filter(t => t.who === e);
const CART = [['El gran toldo', 'cueros sobre costillas enormes, con el fuego adentro'], ['Las ruedas', 'tablones y hueso: el toldo ya no se desarma para dormir en otro lado'], ['Las torres y los tambores', 'de arriba se ve la caza, y el tambor avisa']];
function orcCard(el, e, st) {
  const U = st.up, hands = (U?.by ?? []).filter(o => world.has(o, 'Person'));
  const v = villageById(village, st.village ?? 0), people = popByVillage[st.village ?? 0] ?? villagers, boss = v ? chiefOf(world, v) : null;
  const T = [...(v?.trophies ?? [])].reverse(), D = [...(v?.duels ?? [])].reverse();
  if (st.loose) placeCard(el, e, { img: townIcon('orcLoad'), title: st.name, act: st.drag != null && world.has(st.drag, 'Person') ? `A la rastra: lo lleva ${nameOf(world, st.drag)}` : 'Desarmado, esperando que alguien lo lleve', folk: [['Lo lleva', st.drag != null ? [st.drag] : []]], body: st.cart ? '<p>Va cargado en un carro. Cuando clavan el tótem en el lugar nuevo, cada cosa se vuelve a armar al lado.</p>' : '<p>Va doblado sobre dos varas que se arrastran. Cuando clavan el tótem en el lugar nuevo, cada cosa se vuelve a armar al lado.</p>' });
  else if (st.kind === 'work') {
    const who = (st.by ?? []).filter(o => world.has(o, 'Person')), all = orcParts(st.of);
    placeCard(el, e, { img: townIcon(st.of === 'horde' ? 'orcCity' : st.of === 'horde1' ? 'orcHall' : 'orcHalf'), title: st.name, act: `${st.parts} de ${all} partes puestas`, tiles: [res('build', 'Obra', st.parts / all, '#c9a06a', null, 'cuánto falta para terminarla.')],
      folk: [['Trabaja', who]], what: 'Cómo se hace', body: '<p>Los palos salen de los árboles y los cueros de lo que cazan. Se ata, no se clava: así se puede desarmar.</p>' });
  } else if (st.kind === 'hut') {
    homeCard(el, e, st, { img: townIcon(st.horde > 2 ? 'orcCity' : st.horde > 1 ? 'orcWheels' : st.horde ? 'orcHall' : (st.level ?? 1) > 1 ? 'orcBig' : 'orcTent'), act: U ? workLine(ORC_GROW[U.of].label, U.parts, orcParts(U.of)) : '', level: [st.horde ? 2 + st.horde : st.level ?? 1, 5], by: ['La agrandan', hands], parts: CART.slice(0, st.horde ?? 0),
      note: st.horde > 1 ? '<p>Una casa que viaja. En 1253 un viajero vio a los mongoles llevar sus casas armadas arriba de carros, con 22 bueyes tirando de una sola.</p>' : st.horde || (st.level ?? 1) > 1 ? '<p>Los cueros se apoyan en costillas. Hace 18.000 años, en Ucrania, hubo gente que hizo sus casas con huesos de mamut.</p>' : '<p>Varas y cueros cosidos. Se desarma en un rato y se va con ellos cuando la caza se termina.</p>' });
  } else if (st.kind === 'pit') {
    const beat = st.drum != null && world.has(st.drum, 'Person') ? st.drum : null, n = Math.floor(st.meat ?? 0);
    placeCard(el, e, { img: townIcon('orcPit'), title: st.name, act: beat != null ? `${nameOf(world, beat)} toca el tambor` : st.lit ? 'Prendido' : 'Apagado', tiles: [res('food', 'Asándose', n / 6, '#d8743a', n, 'la carne que hay en la vara. Se la comen esta noche.')],
      folk: [['Toca el tambor', beat != null ? [beat] : []], ['Alrededor', near(e)]], secs: [cutsSec(st), st.tale ? sec('cuentan', 'Lo último que contaron', st.tale, row('book', st.tale)) : null], body: '<p>De noche se juntan acá: uno toca el tambor, los demás comen, y cada uno cuenta su mejor caza.</p>' });
  } else if (st.kind === 'smoker') {
    const n = st.hung ?? 0, r = st.ready ?? 0; placeCard(el, e, { img: townIcon('orcSmoker'), title: st.name, act: n ? 'Echando humo' : r ? 'Hay carne lista' : 'Vacío', tiles: [res('food', 'En el humo', n / SMOKE_ROOM, '#d8743a', n, 'la carne que se está ahumando. Tarda menos de medio día.'), res('star', 'Lista', r / SMOKE_ROOM, '#8c4a36', r, 'la que ya se puede bajar y guardar.')], folk: [['Al lado', near(e, 1.8)]], secs: [cutsSec(st, 'En el humo')],
      body: '<p>El humo lento seca la carne y la cuida. Así se guarda para cuando no hay caza, y no se echa a perder.</p>' });
  } else if (st.kind === 'ring') {
    const d = v?.duel; placeCard(el, e, { img: townIcon('orcRing'), title: st.name, act: d ? `${nameOf(world, d.a)} contra ${nameOf(world, d.b)}` : boss != null ? `Manda ${nameOf(world, boss)}` : 'Nadie manda todavía',
      tiles: [aroundRes(e), res('sword', 'Peleas', D.length / 10, '#d8743a', D.length, 'las últimas que se pelearon acá.')], folk: [['Pelea', d ? [d.a, d.b] : []], ['Manda', boss != null ? [boss] : [], false], ['Alrededor', near(e)]], secs: [sec('duelos', 'Peleas', D.length ? `Ganó ${D[0].win}` : 'Ninguna', D.slice(0, 10).map(q => row('sword', `ganó ${q.win} contra ${q.lose}`, `Día ${q.day}`)).join('') || row('calm', 'Nadie desafió a nadie'))],
      body: '<p>Se pelea a mano limpia y hasta que uno afloja. El que gana manda; el que pierde vuelve a comer con los demás.</p>' });
  } else {
    const inv = world.get(e, 'Inventory'), food = foodIn(inv);
    placeCard(el, e, { img: townIcon('orcTotem'), title: st.name, sub: `Comen de acá ${people} ${people === 1 ? 'persona' : 'personas'}`, act: v?.move ? 'El campamento se está mudando' : v?.leanAt != null ? 'Hay poca caza cerca: van a salir a mirar lejos' : boss != null ? `Manda ${nameOf(world, boss)}` : 'Nadie manda todavía',
      tiles: [foodRes(food, people)],
      store: ['Guarda', inv.items], folk: [['Manda', boss != null ? [boss] : [], false], ['Al lado', near(e, 2)]], secs: [sec('trofeos', 'Trofeos', few(T.slice(0, 3).map(t => t.beast)) || 'Ninguno', T.slice(0, 10).map(t => row('skull', `lo venció ${t.by}, día ${t.day}`, `${cap(t.beast)}:`)).join('') || row('calm', 'Todavía no colgaron ninguno')), null],
      body: '<p>Donde está el tótem, está el campamento. Al pie guardan la comida y los cueros, y arriba cuelgan lo que vencieron.</p>' });
  }
}
// Lo que levantan los enanos (world/dwarf-folk.js).
const hoardOf = id => villageById(village, id ?? 0)?.hoard ?? [], dwarfWorks = e => hoardOf(world.get(e, 'Home')?.village).filter(q => q.who === e);
const DEEP = [['El patio', 'casas en las paredes y chimeneas que dejan entrar el aire'], ['El canal', 'el agua llega hasta abajo, y las setas dan más'], ['La gran bóveda', 'un salón donde entran todos'], ['Las runas', 'oro adentro de la piedra: abajo hay luz de noche']];
function dwarfCard(el, e, st) {
  const v = villageById(village, st.village ?? 0), people = popByVillage[st.village ?? 0] ?? villagers, U = st.up, hands = U?.by.filter(o => world.has(o, 'Person')) ?? [];
  if (st.kind === 'work') {
    const who = (st.by ?? []).filter(o => world.has(o, 'Person'));
    placeCard(el, e, { img: townIcon(st.of === 'city' ? 'dwarfCity' : st.of === 'deep1' ? 'dwarfDeep' : 'dwarfHalf'), title: st.name, act: `${st.parts} de ${STONES[st.of]} piedras puestas`, tiles: [res('build', 'Obra', st.parts / STONES[st.of], '#c9b28a', null, 'cuánto falta para terminarla.')],
      folk: [['Trabaja', who]], what: 'Cómo se hace',
      body: '<p>Cada piedra salió de la galería y la trajeron en brazos. No la pegan con nada: la eligen para que calce.</p>' });
  } else if (st.kind === 'hut') {
    const D = st.deep ?? 0;
    homeCard(el, e, st, { img: townIcon(D > 1 ? 'dwarfCity' : D ? 'dwarfDeep' : (st.level ?? 1) > 1 ? 'dwarfCarved' : 'dwarfHome'), act: U ? workLine(GROW[U.of].label, U.parts, STONES[U.of]) : '', level: [D ? 2 + D : st.level ?? 1, 5], by: ['La agrandan', hands], parts: DEEP.slice(0, D),
      note: D ? '<p>Un patio cavado en la tierra, con las casas en las paredes. Abajo no hace ni frío ni calor. En Túnez y en Turquía hubo gente que vivió así de verdad.</p>' : (st.level ?? 1) > 1 ? '<p>Dos pisos sostenidos por arcos: las piedras se aprietan unas contra otras y no necesitan nada que las pegue.</p>' : '<p>Paredes de piedra gorda y techo de losas: guarda el calor y no se quema.</p>' });
  } else if (st.kind === 'cellar') {
    const ripe = ripeCaps(st);
    placeCard(el, e, { img: townIcon('cellar'), title: st.name, act: st.logs > 0 ? `${ripe} de ${LOGS} setas listas` : 'Sin troncos: las setas dejaron de crecer',
      tiles: [res('food', 'Listas', ripe / LOGS, '#d8b48a', ripe, 'setas que ya se pueden cortar.'), res('build', 'Troncos', st.logs / LOG_MAX, '#a8764a', null, 'la madera que les queda para comer. Sin madera no crecen.')],
      body: '<p>Las setas crecen a oscuras, comiéndose la madera de los troncos. Por eso los enanos también hachan árboles.</p>' });
  } else if (st.kind === 'forge') {
    const L = hoardOf(st.village), busy = st.by != null && clock.tick < (st.until ?? 0);
    placeCard(el, e, { img: townIcon((st.level ?? 1) > 1 ? 'dwarfForge2' : 'forge'), title: st.name, act: busy ? `${nameOf(world, st.by)} está cantando` : (st.hot ?? 0) > 0.3 ? 'Prendida' : 'En brasas', tiles: [res('star', 'Nivel', (st.level ?? 1) / 2, '#f2c94c', st.level ?? 1, 'qué tan buena es la fragua. Llega hasta 2.'), res('fire', 'Fuego', st.hot ?? 0, '#f2803a', null, 'qué tan viva está la fragua.'), U ? res('build', 'Agrandando', U.parts / STONES[U.of], '#c9b28a', null, `cuánto falta. Van ${U.parts} de ${STONES[U.of]} piedras.`) : res('book', 'Obras', L.length / 10, '#c9b28a', L.length, 'las que tienen nombre propio y salieron de este pueblo.')],
      folk: [['Canta', busy ? [st.by] : []], ['La agranda', hands], ['Alrededor', near(e)]], secs: [sec('obras', 'Obras con nombre', few(L.slice(-4).reverse().map(q => `«${q.name}»`)) || 'Todavía ninguna', L.slice(-10).reverse().map(q => row('star', `${FINE[q.fine]} · ${q.by}`, `${PIECES[q.what]} «${q.name}»:`)).join('') || row('star', 'Con hierro de sobra van a forjar la primera'))],
      body: '<p>Es el centro del pueblo: de acá salen los picos, las hachas y las obras con nombre propio. De noche se juntan alrededor a cantar, y ahí eligen a quién seguir.</p>' });
  } else if (st.kind === 'stele') {
    const G = [...(v?.grudges ?? [])].reverse(), F = [...(v?.fallen ?? [])].reverse(), open = v ? openGrudges(v).length : 0, T = loreOf(v), wise = Object.entries(v?.lore ?? {}).filter(([, L]) => L.carved);
    placeCard(el, e, { img: townIcon('stele'), title: st.name, act: open ? `${open} sin saldar` : 'Todo saldado', tiles: [res('danger', 'Agravios', G.length / 10, '#e0705d', G.length, 'los daños que tallaron, saldados o no.'), res('book', 'Saberes', wise.length / 8, '#7fb2e8', wise.length, 'los que dejaron tallados para que no se pierdan.'), res('pals', 'Recordados', F.length / 12, '#b49ad8', F.length, 'los que murieron y están nombrados acá.')], folk: [['Al lado', near(e, 1.8)]],
      secs: [wise.length ? sec('tallado', 'Saberes tallados', few(wise.map(([k]) => T[k].name)), wise.map(([k, L]) => row('book', L.n ? `lo descubrió ${L.by}` : `lo descubrió ${L.by}. Hoy nadie lo sabe: espera a quien lo lea`, `${cap(T[k].name)}:`)).join('')) : null, sec('agravios', 'Agravios', G.length ? few(G.slice(0, 3).map(g => g.beast)) : 'Ninguno', G.slice(0, 8).map(g => row('danger', g.paid ? `atacó a ${g.hurt.join(', ')}. ${g.let ? 'Lo perdonaron' : 'Saldado'}` : `atacó a ${g.hurt.join(', ')}. Sin saldar`, `${cap(g.beast)}:`)).join('') || row('calm', 'Nadie les debe nada')),
        F.length ? sec('caidos', 'Los que ya no están', few(F.slice(0, 3).map(q => q.name)), F.slice(0, 12).map(q => row('skull', `día ${q.day}`, `${q.name}:`)).join('')) : null],
      body: '<p>Acá tallan quién les hizo daño, a quién perdieron y lo que descubrieron, para que no se olvide. Un agravio se salda cuando ese animal muere, o cuando ya nadie le guarda rencor.</p>' });
  } else {
    const inv = world.get(e, 'Inventory'), food = foodIn(inv), left = leftIn(st), size = 63 + 14 * (st.depth ?? 1);
    const down = [...world.query('Person', 'Brain')].filter(o => { const b = world.get(o, 'Brain'); return b.inside && b.job?.type === 'Delve' && (world.get(o, 'Home')?.village ?? 0) === (st.village ?? 0); });
    placeCard(el, e, { img: townIcon('dwarfGate'), title: st.name, sub: `Comen de acá ${people} ${people === 1 ? 'persona' : 'personas'}`, act: left > 0 ? `Trabajan en la galería ${st.depth ?? 1}` : 'La galería se agotó: hace falta madera para abrir otra',
      tiles: [foodRes(food, people), res('stone', 'Queda en la roca', left / size, '#9aa2ae', left, 'la piedra, el hierro, el carbón y el oro que todavía no sacaron de esta galería.')],
      store: ['Guarda', inv.items], folk: [['Abajo', down], ['Al lado', near(e, 2)]], secs: raceSecs(v, peopleOf(st.village)),
      body: '<p>La cavaron con sus manos. Es la entrada de la mina y también la despensa: ahí adentro está fresco todo el año.</p>' });
  }
}
// Lo que levantan los aliens (world/alien-folk.js).
const ALOFT = [['La torre', 'una casa redonda con la puerta al ras del suelo, y arriba la luz que se ve de lejos'], ['Los jardines', 'dos canteros a los costados, con hongos de luz'], ['El cielo en el piso', 'dos casas de vidrio para dormir, y las estrellas de su mundo hechas con luces en la tierra']];
function alienCard(el, e, st) {
  if (st.kind === 'melt') {
    const who = (st.by ?? []).filter(o => world.has(o, 'Person'));
    placeCard(el, e, { img: townIcon({ scope: 'scope', bigpod: 'podBig', spire1: 'alienSpire', skycity: 'alienCity' }[st.of] ?? 'podHalf'), title: st.name, act: `${st.parts} de ${MELTS[st.of]} partes levantadas`, tiles: [res('build', 'Obra', st.parts / MELTS[st.of], '#66e0c0', null, 'cuánto falta para terminarla.')],
      folk: [['Trabaja', who]], what: 'Cómo se hace',
      body: '<p>Derriten la tierra con luz y la van subiendo de a poco. No talan ni pican piedra: todo sale del mismo suelo.</p>' });
    return;
  }
  if (st.pod) {
    const U = st.up, ripe = ripeIn(st), wet = (st.water ?? 0) / WATER_MAX;
    homeCard(el, e, st, { img: townIcon(st.spire > 2 ? 'alienCity' : st.spire ? 'alienSpire' : (st.level ?? 1) > 1 ? 'podBig' : 'pod'), act: U ? workLine(ALIEN_GROW[U.of].label, U.parts, MELTS[U.of]) : '', level: [st.spire ? 2 + st.spire : st.level ?? 1, 5], by: ['La agrandan', U?.by], parts: ALOFT.slice(0, st.spire ?? 0),
      more: st.plants ? res('plant', 'Jardín', ripe / DOME_PLANTS, '#66e0c0', ripe, `los hongos de sus jardines que ya se pueden cosechar. Les queda ${Math.round(wet * 100)}% de agua, y sin agua no crecen.`, 'Jardín', wet < 0.15) : null,
      note: st.spire ? '<p>Hacer una ciudad mirando el cielo pasó de verdad: en Chankillo, en Perú, hay trece torres en fila sobre un cerro, y según atrás de cuál salía el sol sabían qué época del año era.</p>' : (st.level ?? 1) > 1 ? '<p>Una vaina con burbujas de vidrio alrededor. El vidrio es tierra que se derritió: donde cae un rayo en la arena pasa lo mismo.</p>' : '<p>Es de tierra derretida, lisa por dentro. Guarda el calor de los que duermen y junta el rocío del aire: al lado siempre hay agua para tomar.</p>' });
    return;
  }
  if (st.kind === 'dome') {
    const ripe = ripeIn(st);
    placeCard(el, e, { img: townIcon('dome'), title: st.name, act: (st.water ?? 0) > 0 ? `${ripe} de ${DOME_PLANTS} hongos listos` : 'Seca: los hongos dejaron de crecer',
      tiles: [res('food', 'Listos', ripe / DOME_PLANTS, '#66e0c0', ripe, 'hongos que ya se pueden cosechar.'), res('water', 'Agua', (st.water ?? 0) / WATER_MAX, '#5fb4e8', null, 'el agua que queda en la tierra. Sin agua no crecen.')],
      body: '<p>Los hongos de luz crecen encerrados, con humedad. El agua la traen del lago en una esfera, y la cosecha va a la cápsula.</p>' });
    return;
  }
  if (st.kind === 'scope') {
    placeCard(el, e, { img: townIcon('scope'), title: st.name, act: clock.tick - (st.eye ?? -1e9) < 60 ? 'Alguien está mirando' : 'Nadie mira ahora', tiles: [aroundRes(e)], folk: [['Al lado', near(e, 2)]],
      body: '<p>Un ojo de vidrio enorme. De día siguen de lejos a los animales y a la gente, sin que se enteren, y lo anotan. De noche buscan en el cielo el lugar de donde vinieron.</p>' });
    return;
  }
  if (st.kind === 'antenna') {
    const saved = Object.entries(villageById(village, st.village ?? 0)?.lore ?? {}).filter(([, L]) => L.carved), T = loreOf(villageById(village, st.village ?? 0));
    const seen = Object.entries(villageById(village, st.village ?? 0)?.seen ?? {}).sort((a, b) => b[1] - a[1]).map(([k, n]) => [k === 'human' ? 'Gente' : SPECIES[k]?.name ?? k, n]);
    placeCard(el, e, { img: townIcon('antenna'), title: st.name, act: st.speaker != null && clock.tick < (st.until ?? 0) ? `${nameOf(world, st.speaker)} está contando ${st.about ?? 'lo que vio'}` : 'De noche se juntan alrededor',
      tiles: [aroundRes(e), res('book', 'Conocen', seen.length / 30, '#7fb2e8', seen.length, 'de cuántas clases de seres ya contaron algo.')], folk: [['Cuenta', st.speaker != null && clock.tick < (st.until ?? 0) ? [st.speaker] : []], ['Alrededor', near(e)]], secs: [sec('saben', 'Lo que ya contaron', few(seen.map(q => q[0])) || 'Todavía nada', seen.map(([k, n]) => row('book', n === 1 ? 'una vez' : `${n} veces`, `${k}:`)).join('') || row('book', 'Todavía no contaron nada')),
        saved.length ? sec('guardado', 'Saberes que guarda', few(saved.map(([k]) => T[k].name)), saved.map(([k, L]) => row('book', L.n ? `lo descubrió ${L.by}` : `lo descubrió ${L.by}. Hoy nadie lo sabe: espera a quien lo escuche`, `${cap(T[k].name)}:`)).join('')) : null],
      body: '<p>Es el centro del pueblo. Cada noche hacen una ronda: uno cuenta con luces lo que vio o enseña algo, y ahí eligen a quién seguir.</p>' });
    return;
  }
  if (st.kind === 'cradle') {
    const B = st.baby;
    placeCard(el, e, { img: townIcon('cradle'), title: st.name, act: !B ? 'Vacía' : B.glow > 0 ? 'La cría crece' : 'La cría espera que alguien le dé luz',
      tiles: B ? [res('pals', 'Creció', B.dev, '#8fd45f', null, 'cuánto le falta para salir caminando.'), res('fire', 'Luz recibida', B.glow, '#c8ff7a', null, 'la luz que le dieron. Sin luz deja de crecer.')] : [],
      folk: B ? [['Madre', [B.mother], false], ['Padre', [B.father], false]] : [],
      body: '<p>Las crías no crecen en la panza: crecen acá, a la vista de todos, con la luz que les dan los suyos.</p>' });
    return;
  }
  const inv = world.get(e, 'Inventory'), food = foodIn(inv), people = popByVillage[st.village ?? 0] ?? villagers;
  placeCard(el, e, { img: townIcon('capsule'), title: st.name, sub: `Comen de acá ${people} ${people === 1 ? 'persona' : 'personas'}`,
    act: larderLine(food, people), tiles: [foodRes(food, people)],
    store: ['Guarda', inv.items], folk: [['Al lado', near(e, 2)]], secs: raceSecs(villageById(village, st.village ?? 0), peopleOf(st.village)),
    body: '<p>La hicieron con tierra derretida y luz, igual a las de su mundo. Acá guardan la comida.</p>' });
}
// El iglú, a medio hacer o terminado (world/ice-folk.js).
function iglooCard(el, e, st) {
  if (!st.igloo) {
    const who = (st.by ?? []).filter(o => world.has(o, 'Person'));
    placeCard(el, e, { img: townIcon('iglooHalf'), title: st.name, act: `${st.blocks} de ${BLOCKS} partes levantadas`, tiles: [res('build', 'Obra', st.blocks / BLOCKS, '#cfe0f2', null, 'cuánto falta para cerrar el techo.')],
      folk: [['Trabaja', who]], what: 'Cómo se hace',
      body: '<p>Cortan bloques de nieve dura y los acomodan en espiral, cada vez más inclinados hacia adentro, hasta que el techo se cierra solo.</p>' });
    return;
  }
  homeCard(el, e, st, { img: townIcon('igloo'), act: st.lit ? 'Con la lámpara prendida' : st.qulliq ? 'La lámpara está apagada: no queda grasa' : 'Todavía sin lámpara',
    more: res('fire', 'Grasa', (st.fat ?? 0) / 3, '#f2a63c', st.fat ?? 0, 'para cuántos días alcanza la grasa de la lámpara.'), note: '<p>La nieve corta el viento y guarda el calor de los que duermen adentro. Con una lámpara de grasa de foca se está bien sin abrigo, y la nieve que se derrite al lado da agua para tomar.</p>' });
}
// Colmenar: sus colmenas, la miel y las abejas. Plaza: el fogón y quién está alrededor. Taberna: lo que hay para tomar y quién está adentro.
function apiaryCard(e, st, img) {
  const cols = (grid.hives ?? []).filter(h => h.kept && !h.dead && h.apiary === e), honey = cols.reduce((a, h) => a + h.honey, 0), bees = cols.reduce((a, h) => a + h.bees, 0);
  return { img, title: st.name, act: cols.length ? `${cols.length} de 3 canastos con abejas` : 'Canastos vacíos: espera un enjambre', why: st.why, folk: [['Al lado', near(e, 2)]],
    tiles: [res('home', 'Colmenas', cols.length / 3, '#e0b452', cols.length, 'los canastos con abejas adentro. Entran 3.'), res('honey', 'Miel', honey / (KEPT_MAX * 3), '#e8a33a', Math.floor(honey), 'la miel que hay en las colmenas ahora.'), res('bug', 'Abejas', bees / (BEES_MAX * 3), '#f2c94c', bees, 'cuántas viven en las colmenas, las de adentro y las que salieron. Con el frío quedan menos.')],
    secs: cols.map(h => { const s = livesSec(hiveFolk(h, clock.tick), ['abeja', 'abejas']); if (s) { s[0] = 'viven' + h.slot; s[1] = h.name; s[4] = 'home'; } return s; }),
    body: '<p>Las abejas juntan néctar de las flores de alrededor y lo hacen miel. El apicultor ahúma los canastos (así pican poco) y saca solo lo que sobra. Si una colmena se pone fuerte, enjambra y el apicultor guarda el enjambre en un canasto vacío. Los osos vienen por la miel.</p>' };
}
function plazaCard(e, st, img) {
  const v = villageById(village, st.village ?? 0), wood = v?.storage != null ? countOf(world.get(v.storage, 'Inventory'), 'wood') : 0;
  return { img, title: st.name, act: st.lit ? 'Fogón prendido' : grid.weather === 'rain' ? 'Fogón apagado por la lluvia' : 'Fogón apagado · lo prenden al atardecer', why: st.why, folk: [['Alrededor', near(e)]],
    tiles: [res('fire', 'Fogón', st.lit ? 1 : 0, '#f2803a', st.lit ? 'Sí' : 'No', 'si el fogón está prendido ahora.', st.lit ? 'Prendido' : 'Apagado'), res('wood', 'Leña', wood / 20, '#b07a45', wood, 'la madera del almacén, de donde sale la leña del fogón.'), aroundRes(e)],
    body: '<p>Al atardecer prenden el fogón con leña del almacén, un leño cada tres horas. La gente se junta a charlar, contar historias, cantar y bailar en ronda. En la tierra nevada también lo prenden de día para calentarse. La lluvia lo apaga: entonces van a la taberna, si hay.</p>' };
}
function tavernCard(e, st, img) {
  const inv = world.get(e, 'Inventory'), n = guestsOf(world, e).length, mead = countOf(inv, 'mead'), beer = countOf(inv, 'beer');
  return { img, title: st.name, act: n ? `${n} ${n === 1 ? 'persona adentro' : 'personas adentro'}` : mead + beer ? 'Vacía por ahora' : 'Vacía, y sin nada para tomar', why: st.why,
    tiles: [insideRes(e), res('honey', 'Hidromiel', mead / 16, '#f2b632', mead, 'se hace con miel del colmenar.'), res('cup', 'Cerveza', beer / 16, '#e8c070', beer, 'se hace con trigo del almacén.')],
    body: '<p>De noche los aldeanos vienen a tomar algo, charlar y cantar: es donde más se divierten y se hacen amigos. En la taberna hacen hidromiel con 3 de miel (salen 4) y cerveza con 6 de trigo (salen 4). Adentro arde la chimenea: en la tierra nevada es un buen lugar para calentarse, y cuando llueve vienen todos acá.</p>' };
}
// Un cuerpo: de qué murió, cuánta carne le queda y cuánto falta para que se pudra.
function deadCard(c, name, img) {
  const meat = Math.max(c.crit ? 1 : 0, Math.round(c.meat)), left = (c.rotAt - clock.tick) / TICKS_PER_DAY, extra = carcassText(c);
  return { img, dead: true, title: `Cadáver de ${name}`, act: `Causa: ${c.cause}${extra ? ` · ${extra}` : ''}`,
    tiles: [res('meat', 'Carne', c.meat / Math.max(0.01, c.m0 ?? c.meat), '#d8685a', meat, 'lo que queda para comer. Baja a medida que lo comen.'),
      Number.isFinite(left) ? res('life', 'Se pudre', left / 3, '#8fd45f', left < 1 ? '<1 d' : `${Math.round(left)} d`, 'lo que falta para que se pudra del todo.', 'Se pudre en', left < 0.6) : null],
    body: '<p>Un cuerpo es comida: vienen los cazadores y los carroñeros que lo ven o lo huelen. Lo que nadie come, se pudre.</p>' };
}
// Una persona muerta: quién era, qué le pasó, quién lo quería y quién se está ocupando.
function bodyCard(e, c) {
  const W = c.who, f = c.fare, by = f?.by != null && world.has(f.by, 'Person') ? nameOf(world, f.by) : null, own = Object.entries(W.ties).filter(([o, [rel]]) => rel !== 'rival' && world.has(+o, 'Person'));
  const know = own.filter(([o]) => !world.get(+o, 'Brain')?.loss?.some(L => L.e === e)).length;
  const lo = W.fem ? 'la' : 'lo', doing = by ? { go: `${by} va a buscar el cuerpo`, wrap: `${by} ${lo} está envolviendo`, carry: `${by} ${lo} lleva a ${f.kind === 'burn' ? 'la pira' : 'enterrar'}`, dig: `${by} ${f.kind === 'burn' ? 'arma la pira' : 'cava la tumba'}`, call: `${by} espera a los que vienen a despedir${lo}`, bye: `${cap(lo)} están despidiendo` }[f.phase] : c.wrap ? 'Quedó a mitad de camino' : 'Nadie se ocupó todavía';
  return { ...deadCard(c, W.name, portraitOf(e)), title: W.name, sub: `${W.rank === 'king' && titleOf(W) ? `Era ${titleOf(W).trim()}` : W.rank === 'gov' ? 'Gobernaba el pueblo' : W.rank ? 'Mandaba en el pueblo' : 'Vivía en el pueblo'}${W.fame ? `, ${W.fame}` : ''} · ${howText(c.cause, W.fem)}`, face: true, act: doing,
    body: null, tiles: c.wrap ? null : deadCard(c, W.name, null).tiles, secs: [
      sec('ocupa', 'Quién se ocupa', by ? `${by} y ${f.kind === 'burn' ? 'una pira' : 'una tumba'}` : c.wrap ? 'Está envuelto' : 'Nadie todavía',
        `${row('self', doing)}${f?.why && by ? row('think', f.why.replace(/^./, k => k.toUpperCase()), `${by} eligió ${f.kind === 'burn' ? `quemar${lo}.` : `enterrar${lo}.`}`) : ''}${c.wrap ? row('home', 'Envuelto y cuidado, ningún animal lo toca') : row('meat', 'Si nadie se ocupa, lo encuentran los animales')}`, 'self'),
      sec('suyos', 'Los suyos', own.length ? (know === own.length ? 'Ya lo saben' : know ? 'Algunos todavía no lo saben' : 'Todavía no lo saben') : 'No tenía familia ni amigos cerca',
        own.map(([o, [rel]]) => row(rel === 'amigo' ? 'pals' : 'heart', world.get(+o, 'Brain')?.loss?.some(L => L.e === e) ? 'todavía no lo sabe' : 'ya lo sabe', `${cap(relText(rel, W.fem).replace(/^su /, ''))} de ${nameOf(world, +o)}:`)).join(''), 'heart'),
    ] };
}
// Comercio de un pueblo: quién anda afuera y los últimos cambios (world/trade.js).
function tradeSec(v) {
  if (!v) return null;
  const T = v.caravan && world.get(v.caravan.trader, 'Brain')?.trade, all = allVillages(village), who = k => { const u = all.find(t => (t.id ?? 0) === k); return u ? factionOf(u).name : 'un pueblo que ya no está'; }, rows = [];
  if (T) rows.push(row('sack', T.phase === 'load' ? `prepara un viaje a ${who(T.to)}` : amount(T.got) ? `vuelve de ${who(T.to)} con ${bundle(T.got)}` : amount(T.bag) ? `va a ${who(T.to)} con ${bundle(T.bag)}` : T.want ? `va a ${who(T.to)} a buscar ${ITEM_NAMES[T.want]}` : `vuelve de ${who(T.to)} con las manos vacías`, `${nameOf(world, v.caravan.trader)}:`));
  const done = all.flatMap(t => (t.deals ?? []).filter(D => t === v || D.to === (v.id ?? 0)).map(D => ({ ...D, by: factionOf(t).name, with: who(D.to) }))).sort((a, b) => b.at - a.at);
  for (const D of done.slice(0, 4)) rows.push(row('bread', dealText(D), `Cambio ${ago(clock.tick, D.at)}:`));
  return rows.length ? sec('comercio', 'Comercio', T ? (T.sea ? 'Hay un barco en viaje' : 'Hay alguien en viaje') : done.length === 1 ? `${done.length} cambio hace poco` : `${done.length} cambios hace poco`, rows.join('')) : null;
}
// Un barco: de quién es, qué está haciendo y qué lleva. El ballenero, además, su tripulación y cómo está el casco.
const BOAT_USE = { umiak: 'Palos que trajo el mar, atados con tiras de cuero y forrados con cueros de foca cosidos. Es liviano: lo suben al hielo a pulso. Con él pescan mar adentro, cazan focas y cruzan a la costa a buscar leña, piedra y bayas, o a comerciar con otros pueblos.', raft: 'Balsa de troncos para pescar cerca de la orilla.', boat: 'Bote de pesca con vela: llega más lejos que la balsa y trae más pescado.', cargo: 'Lleva lo que sobra a los pueblos de la costa y trae lo que falta. Si allá no hay muelle, arrima en la playa. Zarpa con hasta 16 cosas en la bodega.',
  whaler: 'Lo llevan entre tres y cuatro personas que se animan a subir. Buscan ballenas donde las vieron, les clavan el arpón y aguantan mientras la ballena arrastra el barco. Puede cortar la soga o golpear el casco con la cola. Al costado del barco le sacan la grasa y la derriten a bordo. No cazan crías, madres ni preñadas, y si vieron pocas ballenas no salen.' };
const boatPics = new Map();
const boatPic = (kind, color) => { const k = `${kind}|${color}`; if (!boatPics.has(k)) boatPics.set(k, boatArt(kind, color).c.toDataURL()); return boatPics.get(k); };
function boatCard(e) {
  const bt = world.get(e, 'Boat'), v = villageById(village, bt.village ?? 0), T = bt.trip, on = (bt.hands?.length ? bt.hands : bt.crew != null ? [bt.crew] : []).filter(o => world.has(o, 'Person')), load = bt.out != null && world.has(bt.out, 'Brain') && world.get(bt.out, 'Brain').trade, hold = Object.entries(load && load.sea && load.left ? { ...load.bag, ...load.got } : bt.hold?.items ?? {}).filter(([, n]) => n > 0), big = bt.kind === 'whaler';
  if (bt.kind === 'umiak') {
    const ok = seaworthy(bt), made = [...new Set(bt.by ?? [])].filter(o => world.has(o, 'Person')), r = riderOf(world, e);
    return placeOf(null, { img: umiakPic(bt.built ?? 0, bt.hull).toDataURL(), title: `${bt.war ? 'Bote de guerra' : hullName(bt)}${ok ? '' : ' a medio hacer'}`, sub: v ? `De ${factionOf(v).name}` : null, act: !ok ? (bt.war ? 'Lo están haciendo entre los que van a pelear' : bt.hull ? 'Lo está haciendo un enviado' : partsText(bt)) : bt.at ? 'Esperando en la costa de enfrente' : bt.ashore ? (bt.hull ? 'Guardado en la orilla' : 'Guardado sobre el hielo') : 'En el mar',
      tiles: ok ? null : [res('build', 'Armado', (bt.built ?? 0) / PARTS, '#f2c94c', `${Math.round((bt.built ?? 0) / PARTS * 100)}%`, 'cuántas piezas ya tiene puestas.')],
      store: ['Lleva', Object.fromEntries(hold)], folk: [['Lo lleva', r != null ? [r] : []]], made: ['Lo hicieron', made],
      body: `<p>${bt.war ? 'Lo hicieron entre los que iban a pelear, para cruzar el mar. Entran tres y reman los tres. En la borda van los escudos, con el color de su pueblo. Queda en la orilla para la próxima vez.' : HULLS[bt.hull]?.use ?? BOAT_USE.umiak}</p>` });
  }
  const act = big ? (T ? tripText(T) : v?.whaleCall?.ship === e ? 'Esperando que suba la gente' : heldIn(bt) > 0 ? 'En el puerto, con la bodega cargada' : 'En el puerto') : bt.moving ? 'Navegando' : load && ['visit', 'deal', 'return'].includes(load.phase) ? 'Esperando al comerciante' : on.length ? 'Con gente a bordo' : 'Amarrado';
  return placeOf(null, { img: boatPic(bt.kind, grid.terrColors?.[bt.village ?? 0] ?? '#d23a4a'), title: BOATS[bt.kind].name, sub: v ? `De ${factionOf(v).name}` : null, act,
    tiles: !big ? [res('pals', 'A bordo', on.length / 2, '#8fd45f', on.length, 'cuántas personas lleva ahora.'), res('sack', 'Carga', hold.reduce((a, q) => a + q[1], 0) / 16, '#d8c23c', hold.reduce((a, q) => a + q[1], 0), 'cuántas cosas lleva guardadas.')] : [res('build', 'Casco', bt.hull ?? 1, (bt.hull ?? 1) < 0.5 ? '#e05d5d' : '#8fd45f', `${Math.round((bt.hull ?? 1) * 100)}%`, 'cómo está el barco. Los coletazos lo rompen y en el puerto lo arreglan.'), res('home', 'Bodega', heldIn(bt) / BOATS.whaler.hold, '#d8c23c', heldIn(bt), `lo que trae guardado. Entran ${BOATS.whaler.hold} cosas.`)],
    store: ['Bodega', Object.fromEntries(hold)], folk: [['A bordo', on]],
    body: `<p>${BOAT_USE[bt.kind]}</p>` });
}
// ---- seguir con la cámara (render/follow.js) ----
// A quién se puede seguir de lo que está elegido: todo lo que anda por su cuenta. Los corales no se mueven.
const goes = who => (typeof who === 'object' ? !who.gone : world.has(who, 'Position') && (world.has(who, 'Mover') || world.has(who, 'Boat')));
function mover() {
  const who = selected ?? ((thing?.k === 'critter' && thing.o.k !== 'coral') || thing?.k === 'bug' ? thing.o : null);
  return who != null && goes(who) ? who : null;
}
// Dónde se lo ve ahora: entre su lugar del paso anterior y el de este, igual que su dibujo.
function seenAt(who) {
  if (typeof who === 'object') return [who.rx ?? who.x, who.ry ?? who.y];
  const p = world.get(who, 'Position'), m = world.get(who, 'Mover'), near = m?.lx != null && Math.hypot(p.x - m.lx, p.y - m.ly) < 1.4;
  return near ? [m.lx + (p.x - m.lx) * clock.alpha, m.ly + (p.y - m.ly) * clock.alpha] : [p.x, p.y];
}
// En qué punto de la pantalla va: el medio de lo que la ficha deja libre. Se mide de a ratos, porque preguntarlo rehace la página.
let clear = [0, 0], clearAt = 0;
function clearSpot(fresh) {
  const now = performance.now(); if (!fresh && now - clearAt < 250) return clear;
  clearAt = now;
  const r = $('panel').getBoundingClientRect(), s = stage.getBoundingClientRect(), wide = r.width / s.width;
  let x = s.width / 2, y = s.height / 2;
  if (wide > 0.6) y = r.top - s.top > s.height * 0.35 ? (r.top - s.top + 90) / 2 : y;   // de lado a lado, abajo: queda libre lo de arriba, menos el reloj
  else if (wide > 0.3) x = r.left - s.left < s.width / 2 - r.width / 2 ? (r.right - s.left + s.width) / 2 : (r.left - s.left) / 2;
  return clear = [x, y];
}
function follow() { const who = mover(); if (who == null) return false; chase.start(who, cam, clearSpot(true), TILE); showPanel(); return true; }
function unfollow() { if (chase.stop()) showPanel(); }
// Recién elegido: si «Seguir de cerca» está prendido en Ver, la cámara se va con este. Si no, sigue con el que venía, aunque se mire la ficha de otro.
function chosen() { if (settings.follow) follow(); }
function followStep(ms) {
  if (chase.who == null || menu.isOpen || meter.busy || !playing) return;
  if (!goes(chase.who)) {                                                // murió o se fue. Si su ficha estaba cerrada, se avisa
    const b = $('chaser').hidden ? null : $('chaser').querySelector('b'), name = b && ('nolang' in b.dataset ? `\u2060${b._t}\u2060` : b._t);
    unfollow(); if (name) toast(`${name}: ya no está, la cámara deja de seguir`); return;
  }
  chase.step(ms, cam, ...seenAt(chase.who), clearSpot(), TILE, Math.min(viewW, viewH));
}
// Tecla G: sigue al elegido o, si no hay ninguno, al que está debajo del puntero. Otra vez: lo suelta.
function toggleChase() {
  if (chase.who != null) { unfollow(); return; }
  if (mover() == null && infoAt) selectAt(...infoAt);
  if (chase.who == null && !follow()) toast('Apuntá a un animal o a una persona y apretá G para seguirlo');
}
// Mientras la cámara sigue a alguien y su ficha no está abierta, un cartelito dice a quién. Tocar el nombre abre su ficha; la cruz lo suelta.
function showChaser() {
  const who = chase.who, el = $('chaser');
  if (who != null && !goes(who)) return;                                 // murió o se fue: lo cierra followStep, que avisa
  if (who == null || who === mover()) { el.hidden = true; return; }
  const o = typeof who === 'object' ? { c: who } : { e: who }, b = el.querySelector('b');
  const own = fighterOf(grid, o.e, o.c)?.name, name = own ?? (o.e != null && world.has(o.e, 'Boat') ? BOATS[world.get(o.e, 'Boat').kind].name : whoIs(o));
  b.toggleAttribute('data-nolang', !!own || !!world.get(o.e, 'Person')?.own);   // el nombre que puso quien juega no se traduce
  if (b._t !== name) b.textContent = b._t = name;
  el.hidden = false;
}
$('chaser').addEventListener('click', ev => {
  if (ev.target.closest('[data-stop]')) { unfollow(); return; }
  const who = chase.who; if (who == null) return;
  selected = typeof who === 'object' ? null : who; thing = selected != null ? null : { k: grid.bugs?.includes(who) ? 'bug' : 'critter', o: who };
  forgetTip(); showPanel();
});
function toggleFollow() {
  setSetting('follow', !settings.follow);
  document.querySelector('[data-v="follow"]')?.setAttribute('aria-pressed', settings.follow);
  if (settings.follow) follow(); else unfollow();
  toast(settings.follow ? 'Seguir de cerca, prendido: la cámara va con el que toques' : 'Seguir de cerca, apagado');
}
// ---- el susurro (world/whisper.js) ----
let calling = null;                                                    // a quién se le está por decir «Andá a un lugar»: falta tocar dónde
const told = new Set();                                                // a los que se les habló hace poco, para dibujar la luz
const chosenOne = () => (selected != null ? { e: selected } : thing?.k === 'critter' ? { c: thing.o } : thing?.k === 'bug' ? { c: thing.o, bug: true } : null);
const whoIs = o => (o.e != null ? displayName(world, o.e) : cap(critName(o.c)));
// En el simulador de peleas el Susurro es una orden para uno (world/arena-god.js): order: { f, k } falta tocar dónde o a quién.
let order = null;
const fighterAt = o => (o ? fighterOf(grid, o.e, o.c ?? o.b) : null);
const chosenFighter = () => { const o = grid?.arena && chosenOne(); return o ? fighterAt(o) : null; };
function command(f, k, at = null) {
  slices.finish(); order = null;
  if (arenaGod.tell(world, f, k, at, clock.tick) && !clock.speed) toast('Te escuchó: lo hace cuando saques la pausa');
  showPanel();
}
function commandAt(sx, sy, touch) {
  if (order && (order.f.dead || order.f.zed)) order = null;
  if (order?.k === 'go') { const [x, y] = worldAt(sx, sy), [tx, ty] = tileAt(sx, sy); if (grid.inside(tx, ty)) command(order.f, 'go', { x, y }); return; }
  const f = fighterAt(touched(sx, sy, touch));
  if (order?.k === 'hit') { if (!f || f.dead) { toast('Tocá al rival que querés que ataque'); return; } if (f.side === order.f.side) { toast('Ese es de su propio bando: tocá a un rival'); return; } command(order.f, 'hit', { t: f }); return; }
  if (!f) { toast('Tocá a uno de los que pelean para darle una orden'); return; }
  pickFighter(f);
}
function pickFighter(f) { selected = f.c ? null : f.e; thing = f.c ? { k: f.bug ? 'bug' : 'critter', o: f.c } : null; showPanel(); chosen(); }
function drawOrders(ctx, vw, vh, now) {
  if (tool.god !== 'whisper') order = null;
  const L = [], spots = [];
  for (const f of grid.arena.list) {
    const O = f.order; if (!O || O.done || f.dead) continue;
    const p = KIT.at(world, f); if (clock.tick - O.at < 90) L.push({ x: p.x, y: p.y, h: Math.max(0.4, f.b * 3) + (f.c?.z ?? 0) });
    if (O.k === 'go') spots.push({ x: O.x, y: O.y }); else if (O.k === 'hit') { const q = KIT.at(world, O.t); spots.push({ x: q.x, y: q.y }); }
  }
  if (L.length || spots.length) drawWhispers(ctx, cam, TILE, vw, vh, now, L, spots);
}
function sayTo(o, k, at = null) {
  if (!whisper(world, grid, village, o, k, clock.tick, at)) return;
  told.add(o); calling = null; omenOn(o, 'voice');
  if (!clock.speed) toast('Te escuchó, pero con el juego en pausa no puede pensarlo');
  showPanel();
}
function answered({ o, yes, why, cured }) {
  if (cured) { feats.did('envos'); lookFeats(); }
  toast(!yes ? `${whoIs(o)} no puede: ${why}` : why ? `${whoIs(o)} te hizo caso, aunque ${why}` : `${whoIs(o)} te hizo caso`, 3500);
}
function whisperAt(sx, sy, touch) {
  if (grid.arena) { commandAt(sx, sy, touch); return; }
  if (calling && canHear(world, calling)) {
    const [tx, ty] = tileAt(sx, sy); if (!grid.inside(tx, ty)) return;
    sayTo(calling, 'go', [tx, ty]); return;
  }
  const t = beingAt(sx, sy, touch, t => canHear(world, t.k === 'critter' || t.k === 'bug' ? { c: t.o } : t.k ? null : { e: t.e }));
  if (!t) { toast('Tocá a una persona, un animal o un insecto para hablarle'); return; }
  selected = t.k ? null : t.e; thing = t.k ? t : null; showPanel(); chosen();
}
// Lo que va debajo del nombre: qué le dijiste y qué contestó y, con el Susurro en la mano, las ideas para elegir.
function voiceTop(o) {
  if (!o || !canHear(world, o)) return '';
  const S = voiceStatus(world, o), hand = tool.god === 'whisper', wait = calling && (calling.e ?? calling.c) === (o.e ?? o.c);
  const said = S ? `<p class="voice ${S.tone}"><b>«${S.say}»</b> <span>${S.text}</span></p>` : '';
  if (!hand) return said;
  if (wait) return `${said}<p class="voice think"><span>Tocá en el mapa el lugar adonde querés que vaya</span></p><div class="ideas"><button data-whisper="no">Mejor otra cosa</button></div>`;
  const L = ideasFor(world, village, o);
  return `${said}${L.length ? `<div class="ideas">${L.map(([k, t]) => `<button data-whisper="${k}">${t}</button>`).join('')}</div>` : ''}`;
}
const voiceRows = o => rows('think', voiceText(world, o, clock.tick));
function drawVoices(ctx, vw, vh, now) {
  if (tool.god !== 'whisper') calling = null;
  const L = [], spots = [];
  for (const o of told) {
    const v = canHear(world, o) && (o.e != null ? world.get(o.e, 'Brain') : o.c).whisp;
    if (!v || v.done || v.yes === false) { told.delete(o); continue; }
    if (v.yes == null) { const [x, y] = seenAt(o.e ?? o.c); L.push({ x, y, h: o.e != null ? 1.1 : 0.3 + (o.c.z ?? 0) }); }
    if (v.k === 'go' && v.x != null) spots.push({ x: v.x + 0.5, y: v.y + 0.5 });
  }
  if (L.length || spots.length) drawWhispers(ctx, cam, TILE, vw, vh, now, L, spots);
}
// Cambiarle el nombre a una persona o a un pueblo, desde el lápiz de su ficha. Mientras se escribe, la ficha no se vuelve a dibujar: si no, se perdería el cursor.
let naming = null;                                                         // { e, input }, o { town, input } si es un pueblo; sin input, recién apretó el lápiz
const toName = () => (selected == null && thing?.k === 'town' ? { town: thing.id } : { e: selected });
const stillNaming = N => (N.town != null ? selected == null && thing?.k === 'town' && thing.id === N.town : N.e === selected && world.has(selected, 'Health'));
function nameTown(id, text) {
  const v = allVillages(village).find(t => (t.id ?? 0) === id), old = v && renameTown(world, grid, village, v, text); if (!old) return;
  if (old === 'taken') { toast('Ya hay un pueblo que se llama así: probá con otro nombre', 3500); return; }
  const f = factionOf(v); givenNames([f.name]); kinOf(stats).towns[id] = [f.name, f.color];
  (v.log ??= []).push({ day: clock.day, text: `${old} ahora se llama ${f.name}` }); if (v === village) seenLog = v.log.at(-1);
}
function endNaming(keep = true) {
  const N = naming; naming = null; if (!N) return;
  if (N.town != null) { if (keep && N.input) nameTown(N.town, N.input.value); }
  else if (keep && N.input && world.has(N.e, 'Health') && renamePerson(world, N.e, N.input.value)) givenNames([world.get(N.e, 'Person').name]);
  $('panel')._html = null; showPanel();
}
function startNaming() {
  const h = $('panel').querySelector('.plate h2, .pt h2'), N = toName(), v = N.town != null && allVillages(village).find(t => (t.id ?? 0) === N.town); if (!h || (!v && selected == null)) return;
  const input = Object.assign(document.createElement('input'), { value: v ? factionOf(v).name : world.get(selected, 'Person').name, maxLength: NAME, autocomplete: 'off', spellcheck: false, enterKeyHint: 'done', className: 'rename' });
  input.setAttribute('aria-label', 'Nombre'); input.setAttribute('data-nolang', '');
  naming = { ...N, input }; h.replaceChildren(input); input.focus(); input.select();
  input.onkeydown = ev => { ev.stopPropagation(); if (ev.isComposing) return; if (ev.key === 'Enter') endNaming(); else if (ev.key === 'Escape') endNaming(false); };
  input.onblur = () => { if (naming?.input === input) endNaming(); };
}
const Z_MEANS = { hp: 'cuánto le falta para caer. A un zombie no se le cura ninguna herida.' };
function zombieCard(el, e) {                                              // el que se convirtió: ya no tiene necesidades ni recuerdos que mostrar
  const h = world.get(e, 'Health'), b = world.get(e, 'Brain'), F = world.get(e, 'Sex')?.sex === 'F', ga = (m, f) => F ? f : m, human = !!b.mad.was?.human, id = world.get(e, 'Species').id, ageNow = world.has(e, 'Age') ? ` · ${daysOld(world.get(e, 'Age').ticks)}` : '';
  setPanel(el, { being: true, img: human ? portraitOf(e) : animalPic(e), whole: wholeOf(e), face: human, title: displayName(world, e), sub: human ? (R => R ? `Era ${/^(alien|orco)/i.test(R.woman) ? 'un' : ga('un', 'una')} ${ga(R.man, R.woman).toLowerCase()}` : ga('Era un hombre', 'Era una mujer'))(RACES[b.mad.was.has.Person?.race]) + ageNow : `${SPECIES[id].name} · ${ga('Macho', 'Hembra')}${ageNow}`,
    tags: stateTags(e, ga, { soul: b }), act: b.label, tiles: livingTiles([LIFE.hp(h.hp / h.max, ga)], Z_MEANS), secs: [zombieSec(e, F), luckSec(e)].filter(Boolean) });
}
// Los de la misma especie que lo elegido, en orden, para pasar de uno a otro con las flechas de la ficha. De la gente, los de su pueblo.
function kindred(all = false) {
  if (grid.arena) return [];
  const o = selected == null && (thing?.k === 'critter' || thing?.k === 'bug') ? thing.o : null, out = [], add = x => { out.push(x); return !all && out.length > 1; };   // para saber si hay flechas alcanza con dos
  if (o) { if (!o.gone) for (const c of thing.k === 'bug' ? grid.bugs : grid.critters) if (c.k === o.k && !c.gone && add(c)) break; return out; }
  if (selected == null || !world.has(selected, 'Health') || world.has(selected, 'Carcass')) return out;
  if (world.has(selected, 'Person')) { const v = world.get(selected, 'Home')?.village ?? 0, r = world.get(selected, 'Person').race; for (const e of world.query('Person', 'Health', 'Home')) if (!world.has(e, 'Carcass') && (world.get(e, 'Home').village ?? 0) === v && world.get(e, 'Person').race === r && add(e)) break; return out; }
  const id = world.get(selected, 'Species')?.id; if (id) for (const e of world.query('Species', 'Health', 'Position')) if (world.get(e, 'Species').id === id && !world.has(e, 'Carcass') && add(e)) break;
  return out;
}
function stepTo(d) {
  const L = kindred(true), i = L.indexOf(selected ?? thing?.o); if (i < 0 || L.length < 2) return;
  const o = L[(i + d + L.length) % L.length], was = chase.who != null && chase.who === mover(); if (typeof o === 'object') { selected = null; thing = { k: thing.k, o }; } else { selected = o; thing = null; }
  forgetTip(); if (was) { chase.stop(); follow(); } else { chase.stop(); const [x, y] = seenAt(o), [cx, cy] = clearSpot(true); cam.x = cx - x * TILE * cam.z; cam.y = cy - y * TILE * cam.z; chosen(); }   // la cámara va con él, sin cambiar cuánto se ve
  showPanel();
}
// Si una frase de la ficha de alguien falla, igual se abre con lo básico: antes quedaba en pantalla la del anterior, y parecía que tocarlo no hacía nada (v923).
// El error se anota en la consola una vez, para que revisar.mjs lo encuentre.
const cardFails = new Set();
function plainCard(el, e, x) {
  if (!cardFails.has(x.message)) { cardFails.add(x.message); console.error('Ficha de una persona:', x.stack); }
  const h = world.get(e, 'Health'), n = world.get(e, 'Needs'), b = world.get(e, 'Brain'), ga = (m, f) => world.get(e, 'Sex').sex === 'M' ? m : f;
  setPanel(el, { being: true, face: true, img: portraitOf(e), whole: wholeOf(e, b.asleep), title: `<span data-nolang>${displayName(world, e)}</span>`, sub: daysOld(world.get(e, 'Age').ticks), act: b.label, tiles: livingTiles([LIFE.hp(h.hp / h.max, ga), LIFE.food(n.hunger, ga), LIFE.nrg(n.energy, ga), LIFE.sleep(n.sleep ?? 1, ga, b.asleep), LIFE.water(n.thirst ?? 1, ga)]), secs: [] });
}
function showPanel() {
  if (naming) { if (stillNaming(naming)) return; endNaming(); return; }
  const el = $('panel'), who = mover();
  showChaser();
  setChase(who == null ? null : who === chase.who); setStage(stageNow()); setStep(kindred().length > 1);
  if (grid.arena) {
    const f = fighterOf(grid, selected, selected == null && (thing?.k === 'critter' || thing?.k === 'bug') ? thing.o : null);
    if (f) { setPanel(el, { being: true, whole: f.e != null && world.has(f.e, 'Genes') ? wholeOf(f.e, f.dead) : null, dead: f.dead, ...fighterCard(world, f, unitImg(f.unit, f.side), tool.god === 'whisper' ? (order?.f === f ? order.k : 'ask') : null) }); return; }
    selected = null; thing = null; el.hidden = true; el._html = null; return;
  }
  { const k = selected != null && world.has(selected, 'Structure') ? world.get(selected, 'Structure').cave : null; if (k != null && grid.caves?.[k]) { selected = null; thing = { k: 'cave', o: grid.caves[k], i: k }; } }   // un grupo que vive en una cueva: se abre la de la cueva
  if (selected == null && thing) {                                  // algo que no es entidad: un bicho, un panal, una cueva, un volcán
    const card = thingCard(thing);
    if (card) { setPanel(el, thing.k === 'critter' || thing.k === 'bug' || thing.k === 'nave' ? { being: true, ...card } : card); return; }
    thing = null;
  }
  if (selected == null || !world.has(selected, 'Position')) { el.hidden = true; el._html = null; selected = null; return; }
  if (world.has(selected, 'Boat')) { setPanel(el, boatCard(selected)); return; }
  const st = world.get(selected, 'Structure');
  if (st?.kind === 'ruin') {                                       // lo que queda de un edificio abandonado, quemado o destruido
    const r = ruinText(st, clock.tick), left = 1 - st.wear;
    placeCard(el, selected, { folk: null, what: 'Qué pasó', img: ruinPic(st), title: r.title, act: r.act, tiles: [res('home', 'En pie', left, left > 0.5 ? '#8fd45f' : left > 0.28 ? '#f2c94c' : '#e05d5d', `${Math.round(left * 100)}%`, 'cuánto queda del edificio. Cuando llega a cero, desaparece.')], body: r.body });
    return;
  }
  if (st) {
    const img = townIcon(st.nea ? 'neaTomb' : st.hall ? 'hall' : st.kind === 'camp' && st.level ? (st.level > 1 ? 'hut' + houseLook(st) : 'hut') : st.kind === 'hut' && st.level > 1 ? 'hut' + houseLook(st) : st.kind, st.hall || st.kind === 'barracks' ? st.color ?? grid.terrColors?.[st.village ?? 0] : st.nea ? leftKeys(st) : undefined);
    const newborn = st.kind === 'stash' ? villageById(village, st.village ?? 0) : null; if (newborn && !iceTown(grid, newborn) && (!newborn.race || starting(world, newborn))) { startCard(el, selected, st, newborn); return; }
    if ((st.folk || st.alien) && CIVIC.has(st.kind) && !st.loose) { raceTownCard(el, selected, st); return; }
    if (st.folk === 'elf') { elfCard(el, selected, st); return; }
    if (st.folk === 'neander') { neaCard(el, selected, st); return; }
    if (st.folk === 'orc') { orcCard(el, selected, st); return; }
    if (st.folk === 'dwarf') { dwarfCard(el, selected, st); return; }
    if (st.alien) { alienCard(el, selected, st); return; }
    if (st.igloo || st.kind === 'igloo') { iglooCard(el, selected, st); return; }
    if (st.kind === 'stash' && iceTown(grid, villageById(village, st.village ?? 0))) {
      const inv = world.get(selected, 'Inventory'), have = k => countOf(inv, k), food = foodIn(inv), people = popByVillage[st.village ?? 0] ?? villagers;
      placeCard(el, selected, { img: townIcon('cache'), title: st.name, sub: `Comen de acá ${people} ${people === 1 ? 'persona' : 'personas'}`, act: larderLine(food, people),
        tiles: [foodRes(food, people), res('fire', 'Grasa', have('blubber') / 12, '#f0d9c4', have('blubber'), 'lo que queman las lámparas de los iglús.'), res('wood', 'Madera', have('wood') / 10, '#b07a45', have('wood'), 'los troncos que trae el mar: para lanzas y cañas.')],
        store: ['Guarda', inv.items], folk: [['Al lado', near(selected, 2)]], secs: [tradeSec(villageById(village, st.village ?? 0))],
        body: '<p>Un corral de bloques de nieve donde guardan todo. Con este frío la carne queda helada y dura mucho más. Acá también hacen las lanzas, las cañas y las lámparas.</p>' });
      return;
    }
    if (st.kind === 'storage' || st.kind === 'camp') {
      const inv = world.get(selected, 'Inventory');
      const v = villageById(village, st.village ?? 0), people = popByVillage[st.village ?? 0] ?? villagers;
      const have = k => countOf(inv, k), food = foodIn(inv), hunt = village?.huntStats;
      placeCard(el, selected, { img, title: st.name, sub: people ? `Comen de acá ${people} ${people === 1 ? 'persona' : 'personas'}` : null, act: st.upgrade ? `En obra: va a ser ${upgradeOf(st).name.toLowerCase()} · ${Object.entries(upgradeOf(st).cost).map(([k, n]) => `${st.upgrade.have[k] ?? 0}/${n} ${ITEM_NAMES[k]}`).join(', ')}` : larderLine(food, people), why: st.why, store: ['Guarda', inv.items], folk: [['Al lado', near(selected, 2)]],
        tiles: [foodRes(food, people), res('wood', 'Madera', have('wood') / 40, '#b07a45', have('wood'), 'para casas, herramientas y leña.'), res('stone', 'Piedra', have('stone') / 30, '#9aa0a8', have('stone'), 'para casas de piedra, caminos y murallas.')],
        secs: [
          isCapital(v) ? null : sec('lealtad', 'Lealtad', `${loyaltyWord(v)} a la corona`, loyaltyRow(v)),
          tradeSec(v),
          hunt?.kills ? sec('caza', 'Caza', `${hunt.kills} ${hunt.kills === 1 ? 'presa' : 'presas'}`, facts([['meat', hunt.kills, hunt.kills === 1 ? 'presa' : 'presas'], [thingIcon('meat'), hunt.meat, 'de carne']]) + (hunt.meats ? chips(Object.entries(hunt.meats).sort((a, b) => b[1] - a[1]).map(([k, n]) => [thingIcon(k), `<b>${n}</b> ${ITEM_NAMES[k]}`])) : '') + chips(Object.entries(hunt.parts).map(([k, n]) => [thingIcon(Object.keys(ITEM_NAMES).find(q => ITEM_NAMES[q] === k) ?? k), `<b>${n}</b> ${k}`])) + row('meat', 'se come primero, porque se echa a perder', 'La carne') + row('tuft', 'se cosen en abrigos con agujas de hueso', 'El cuero, las plumas y la lana') + row('bone', 'también hacen puntas de lanza', 'Los huesos') + row('sack', 'se guarda como comida', 'La grasa')) : null],
        body: '<p>Los aldeanos traen aquí lo que recolectan, cosechan, talan, pican, ordeñan y carnean, y vienen a comer cuando tienen hambre.</p>' });
    }
    else if (st.kind === 'apiary') placeCard(el, selected, apiaryCard(selected, st, img));
    else if (st.kind === 'plaza') placeCard(el, selected, plazaCard(selected, st, img));
    else if (st.kind === 'tavern') placeCard(el, selected, tavernCard(selected, st, img));
    else if (st.kind === 'rack') {
      const H = hungOn(st), ready = H.filter(p => p.d >= 1).length, wet = grid.weather === 'rain', kinds = ['fish', ...RAW_MEATS], how = ['fresco', 'a medio secar', 'seco'];
      const groups = kinds.flatMap(k => [0, 1, 2].map(s => [k, s, H.filter(p => p.k === k && stageOf(p) === s).length])).filter(g => g[2]);
      placeCard(el, selected, { img, title: st.name, act: wet && H.length ? 'Con la lluvia no se seca nada' : H.length ? `${H.length} de ${RACK_ROOM} lugares ocupados` : 'Las varas están vacías',
        tiles: [res('water', 'Secándose', (H.length - ready) / RACK_ROOM, '#f2c94c', H.length - ready, 'las piezas que todavía tienen agua. Tardan un día o un poco más.'), res('star', 'Listas', ready / RACK_ROOM, '#c88a48', ready, 'las que ya están secas y alguien va a descolgar.'), res('food', 'Salvadas', (st.made ?? 0) / 60, '#8fd45f', st.made ?? 0, 'cuántas piezas secaron acá desde que lo hicieron.')],
        secs: [groups.length ? sec('cuelga', 'Cuelga', few(kinds.map(k => [k, H.filter(p => p.k === k).length]).filter(g => g[1]).map(([k, n]) => `${n} de ${ITEM_NAMES[k]}`)), groups.map(([k, s, n]) => row(thingIcon(s === 2 ? DRY_OF[k] : k), `${n} de ${ITEM_NAMES[k]}`, how[s])).join(''), thingIcon('fish')) : null],
        body: `<p>El sol y el viento les sacan el agua, y secos no se echan a perder. Cuelgan lo que sobra: lo de comer hoy queda en el almacén. Si llueve no se seca, y si llueve mucho se pudre.</p>`, why: st.why, folk: [['Al lado', near(selected, 1.8)]] });
    }
    else if (st.kind === 'leanto') {
      const L = st.who.filter(o => world.has(o, 'Person')), left = leanLeft(st, clock.tick), up = st.done < 1, big = L.filter(o => lifeStage(world, o) !== 'young').length, days = Math.max(1, Math.round(left * 4));
      placeCard(el, selected, { img: leanPic(st, clock.tick), title: leanName(st), sub: up ? 'A medio armar' : !L.length ? 'No duerme nadie' : `${L.length === 1 ? 'Duerme 1' : `Duermen ${L.length}`} · entran 2 y sus hijos chicos`, act: up ? 'Lo están armando' : left < 0.25 ? 'Le faltan hojas: está por venirse abajo' : 'En buen estado',
        tiles: up ? [res('build', 'Hecho', st.done, '#c9a06a', null, 'cuánto falta para terminarlo.')] : [res('bed', 'Lugar', big / 2, '#b48c55', big, 'cuántos grandes duermen acá. Entran dos, con sus hijos chicos.', big === 1 ? 'Ocupado' : 'Ocupados'), res('home', 'Aguanta', left, '#8fd45f', days, 'más o menos cuántos días le quedan. Con lluvia dura menos, y se le ponen hojas nuevas.', days === 1 ? 'Día' : 'Días')],
        folk: [['Duerme acá', L]], what: 'Cómo es',
        body: `<p>${st.make === 'dwarf' ? 'Piedras encajadas y un techo de ramas con musgo.' : st.make === 'elf' ? 'Ramas vivas dobladas y trenzadas: cuando se vayan, siguen creciendo.' : st.make === 'orc' ? 'Varas clavadas y cueros encima, para levantarlo y seguir.' : st.make === 'alien' ? 'Tierra derretida con luz. Adentro queda tibio un rato.' : 'Una vara larga, ramas apoyadas y hojas encima.'} Es para no dormir en el piso hasta tener casa: abriga menos y dura unos días.</p>` });
    }
    else if (st.kind === 'shrine') {
      const v = villageById(village, st.village ?? 0), L = flock(world, v, st.fold), up = st.lv < 3 ? nextStep(world, v, selected, clock.tick) : null, G = st.gifts ?? [];
      placeCard(el, selected, { img: altarPic(st), title: st.lv ? ALTAR_LEVELS[st.lv].name : 'Altar a medio hacer', sub: altarTitle(st), act: v?.feast?.shrine === selected ? `Hoy hay fiesta, para ${v.feast.why}` : st.broke ? 'Alguien lo volteó' : st.parts ? `En obra: ${Math.round(st.parts * 100)}%` : near(selected, 2).length ? 'Hay gente al lado' : 'Ahora no hay nadie', folk: [['Al lado', near(selected, 2)]],
        tiles: [res('pals', 'Creen', L.length / Math.max(1, popByVillage[st.village ?? 0] ?? L.length), '#8fd45f', L.length, 'cuántos del pueblo creen en lo que se reza acá.'), res('food', 'Ofrendas', G.length / 12, '#f2c94c', G.length, 'lo que dejaron. Es de verdad: sale de lo que lleva cada uno, del almacén o del campo. La comida se come en la fiesta.'), res('happy', 'Fiestas', (st.feasts ?? 0) / 6, '#e0a0d0', st.feasts ?? 0, 'cuántas veces festejaron acá.')],
        secs: [sec('historia', 'Su historia', `Lo empezó ${st.by}, el día ${st.day}`, row('pals', `${st.by}, el día ${st.day}`, 'Lo empezó:') + (st.last ? row('bread', `${st.last.n} personas, para ${st.last.why}`, 'La última fiesta:') : '') + (st.broke ? row('tense', st.broke.by ?? 'nadie sabe quién fue', 'Lo volteó:') : '') + (st.kept ? row('sack', Object.entries(st.kept).map(([k, n]) => (n > 1 ? `${n} de ${ITEM_NAMES[k]}` : giftName(k))).join(', '), 'Enterrado al pie:') : '') + (up ? row('build', up.lv === 1 ? 'traen piedras sueltas' : up.lv === 2 ? 'le hacen una figura' : 'le hacen un templo', 'Lo que sigue:') : ''))],
        body: '<p>Acá se juntan a rezar los que quieren, cada uno cuando le nace. Lo hacen ellos, piedra por piedra. Si son varios y tienen con qué, lo agrandan.</p>' });
    }
    else if (st.kind === 'market' && st.shop) {                      // la tienda de alguien (world/shops.js)
      const items = onCounter(world, selected), L = Object.keys(items).filter(k => items[k] > 0).sort((a, b) => (st.ask?.[b] ?? 0) - (st.ask?.[a] ?? 0)), n = L.reduce((a, k) => a + items[k], 0), who = keeperIn(world, selected), o = st.owner != null && world.has(st.owner, 'Person') ? st.owner : null;
      placeCard(el, selected, { img, title: st.name, act: o == null ? 'Nadie la atiende: otro puede abrir acá' : who != null ? 'Abierta' : 'Cerrada por ahora',
        tiles: [res('sack', 'Vende', n / 12, '#e0b452', n, 'cuántas cosas hay sobre el mostrador. Son de verdad, y son de quien atiende.'), res('star', 'Ventas', (st.sales ?? 0) / 10, '#f2a65a', st.sales ?? 0, 'cuántas veces le compraron.'), res('coin', 'Cobró', (st.took ?? 0) / 40, '#f2c94c', String(st.took ?? 0).replace('.', ','), 'cuántas monedas cobró en total, contando lo que le quedaron debiendo.')],
        store: ['Vende', items], folk: [['Atiende', who != null ? [who] : []], ['Es suya', o != null ? [o] : [], false]], secs: [L.length ? sec('mostrador', 'Precios de hoy', n === 1 ? 'Queda una sola cosa' : `Tiene ${n} cosas para vender`, L.map(k => row('coin', `${String(st.ask?.[k] ?? '?').replace('.', ',')} cada una; ${items[k] === 1 ? 'queda 1' : `quedan ${items[k]}`}`, `${ITEM_NAMES[k][0].toUpperCase()}${ITEM_NAMES[k].slice(1)}:`)).join('')) : null, sec('historia', 'Su historia', `La abrió ${st.by}, el día ${st.day}`)],
        body: '<p>La abrió porque quiso, para vender lo que le sobra. Cada cosa vale más cuando falta en el pueblo. Si se le termina, después pide más; si le sobra, baja el precio. Si nadie le compra, cierra.</p>' });
    }
    else if (st.kind === 'market') {
      const items = onCounter(world, selected), L = Object.keys(items).filter(k => items[k] > 0).sort((a, b) => items[b] - items[a]), n = L.reduce((a, k) => a + items[k], 0), who = keeperIn(world, selected), v = villageById(village, st.village ?? 0);
      placeCard(el, selected, { img, title: st.name, act: who != null ? `Atiende ${nameOf(world, who)}` : n ? 'No hay nadie atendiendo' : 'Cerrado por ahora', why: st.why,
        tiles: [res('human', 'Atiende', who != null ? 1 : 0, '#8fd45f', who != null ? 'Sí' : 'No', 'si hay alguien detrás del mostrador ahora.'), res('sack', 'Ofrece', n / 12, '#e0b452', n, 'cuántas cosas hay sobre el mostrador. Son de verdad: salen del almacén y vuelven ahí al cerrar.'), res('star', 'Tratos', (st.deals ?? 0) / 10, '#f2a65a', st.deals ?? 0, 'cuántos cambios se hicieron en este puesto.')],
        store: ['Ofrece', items], folk: [['Atiende', who != null ? [who] : []]], secs: [v ? tradeSec(v) : null],
        body: '<p>Acá vienen a cambiar cosas los de otros pueblos. Atiende el que tiene ganas, de día: trae del almacén lo que sobra, lo ofrece unas horas y después guarda lo que quedó. Si falta comida, no se abre.</p>' });
    }
    else if (st.kind !== 'hut') {                                 // cuartel, molino, herrería
      const what = { lookout: 'Desde arriba se ve el doble de lejos. Sube el que quiere, por turnos: vigila a los animales que andan lejos y avisa cuando un león, un lobo, un oso, un jaguar, un zombie o gente enemiga se acerca al pueblo o a alguien que está afuera. El que oye decide: los chicos corren a casa y los guardias salen. De noche sube un guardia.',
        barracks: 'Los soldados entrenan aquí y se hacen sus lanzas.', mill: 'Muele 3 de trigo y hace 2 panes: la comida que más llena.',
        smithy: 'Forja hachas y picos (talar y picar casi el doble de rápido), azadas de hierro para arar más rápido y las espadas de los soldados. Con carbón de una mina, del mismo hierro salen dos herramientas.',
        granary: 'Con un granero, la comida del pueblo tarda mucho más en echarse a perder. Los que lo tienen más cerca que el almacén dejan y buscan acá la comida.',
        press: 'Prensa 4 aceitunas o 5 semillas de girasol y saca 2 de aceite. Llena tanto como el pan y no se echa a perder: sirve para cuando falta comida, y de noche para las lámparas de las casas.',
        healer: `Los sanadores tratan aquí a los enfermos de gripe y a los mordidos con infección; los enfermos vienen a guardar cama. Con el remedio justo curan mejor: manzanilla o menta para la gripe, aloe o vendas de algodón para las heridas.${village?.cured ? ` Ya curaron así ${village.cured} ${village.cured === 1 ? 'vez' : 'veces'}.` : ''} `,
        memorial: tombText(st),
        pile: 'Los aldeanos dejan aquí lo que juntan si les queda más cerca que el almacén. Cuenta como parte del almacén. Se quita con Borrar.',
        well: 'El pozo de la aldea: aquí vienen a tomar agua y a lavarse. Si hay un lago cerca, prefieren bañarse ahí.',
        dock: `Aquí se arman balsas (6 de madera) y botes de pesca (12 de madera y 2 de lana).` }[st.kind] ?? '';
      placeCard(el, selected, { img, title: st.name, why: st.why, body: `<p>${what}</p>`, ...workplace(selected, st) });
    }
    else if (isCastle(st)) {                                      // la casa de quien guía (world/castle.js)
      const v = villageById(village, st.village ?? 0);
      homeCard(el, selected, st, { img, act: v ? `La casa de quien guía ${factionOf(v).name}` : '', note: '<p>Viven quien guía el pueblo y su familia. Si cambia quien guía, se muda el que sigue.</p>' });
    }
    else {
      const up = st.upgrade, lv = upgradeOf(st), lit = lampLit(st, clock.tick);
      homeCard(el, selected, st, { img, level: [st.level ?? 1, 3], note: HOUSE_NOTE[houseLook(st)] ?? HOUSE_NOTE[1],
        act: up ? `Mejorando a ${lv.name.toLowerCase()} · ${up.work > 0 ? `${Math.round(Math.min(1, up.work / lv.ticks) * 100)}%` : Object.entries(lv.cost).map(([k, n]) => `${up.have[k] ?? 0}/${n} ${ITEM_NAMES[k]}`).join(', ')}` : lit ? `${st.char > 0.06 ? 'Chamuscada' : 'En buen estado'} · con la lámpara de aceite prendida` : '' });
    }
    return;
  }
  if (world.get(selected, 'Carcass')?.crit) {                          // el cuerpo de una criatura chica (world/remains.js)
    const c = world.get(selected, 'Carcass'), k = c.crit.k;
    setPanel(el, deadCard(c, critName(c.crit), critterPic(k))); return;
  }
  const e = selected, sp = SPECIES[world.get(e, 'Species').id], carcass = world.get(e, 'Carcass');
  if (carcass) { const human = world.has(e, 'Person'); setPanel(el, carcass.who ? { ...bodyCard(e, carcass), whole: wholeOf(e, true) } : { whole: wholeOf(e, true), ...deadCard(carcass, human ? displayName(world, e) : displayName(world, e).toLowerCase(), human ? portraitOf(e) : animalPic(e)), face: human }); return; }
  if (world.has(e, 'Person')) { try { personPanel(el, e); } catch (x) { plainCard(el, e, x); } return; }
  if (zombieB(world, e)) { zombieCard(el, e); return; }
  const h = world.get(e, 'Health'), n = world.get(e, 'Needs'), g = world.get(e, 'Genes'), a = world.get(e, 'Age');
  const sex = world.get(e, 'Sex').sex === 'M' ? 'Macho' : 'Hembra', fam = world.get(e, 'Family'), preg = world.get(e, 'Pregnancy');
  const stage = { young: 'cría', adult: sex === 'Macho' ? 'adulto' : 'adulta', old: sex === 'Macho' ? 'viejo' : 'vieja' }[isKid(world.get(e, 'Brain'), clock.tick) ? 'young' : lifeStage(world, e)];
  const due = preg && Math.max(1, Math.ceil((preg.dueAt - clock.tick) / TICKS_PER_DAY));
  const inv = world.get(e, 'Inventory');
  const ls = world.get(e, 'Livestock'), spId = world.get(e, 'Species').id, grown = lifeStage(world, e) !== 'young', female = world.get(e, 'Sex').sex === 'F';
  const product = !ls || !grown ? '' : spId === 'cow' && female ? ` · leche ${Math.round(Math.min(1, ls.milk) * 100)}%`
    : spId === 'sheep' ? ` · lana ${Math.round(Math.min(1, ls.wool ?? 0) * 100)}%` : spId === 'chicken' && female ? ' · pone un huevo por día' : '';
  const pet = world.get(e, 'Pet');
  const tags = [pet && tag(`${spId === 'cat' ? female ? 'Gata' : 'Gato' : female ? 'Perra' : 'Perro'} de la familia de ${pet.byName}`, 'gold', cardIcon('home')), preg && tag(`Preñada · nace en ${due} ${due === 1 ? 'día' : 'días'}`, 'pink', stateURL('cria')), ls && tag(`${ls.led ? 'Domada · camino al corral' : 'Ganado de la aldea'}${product}`, '', cardIcon('home'))];
  const mind = mindOf(world, e), words = traitWords(mind, female), brain = world.get(e, 'Brain'), felt = feltText(brain, female), mem = memorySummary(brain, clock.tick);
  const traits = (words.length ? words : [female ? 'tranquila y pareja' : 'tranquilo y parejo']).join(', ');
  const days = t => Math.floor(t / TICKS_PER_DAY), ga = (m, f) => female ? f : m;
  tags.unshift(...stateTags(e, ga, { cold: coldBlooded(spId) ? brain : null, heat: feelsHeat(spId) ? brain : null, asleep: brain.asleep, venom: h.venom, rad: g.mut || h.scar > 0, felt, salt: brain.eth?.salt }));
  const tired = n.energy < 0.22, drowsy = (n.sleep ?? 1) < 0.25;
  const stateLine = (h.venom ?? 0) > 0.5 ? `${ga('Envenenado', 'Envenenada')} · ${ga('lo', 'la')} picó ${biterName(h.venomBy)}: el veneno le sigue doliendo un rato` : brain.asleep ? 'Se despierta cuando se le pasa el sueño o si oye peligro' : drowsy ? 'Con sueño · busca dónde dormir' : tired ? `${ga('Cansado', 'Cansada')} · se echa a recuperar fuerzas` : '';
  // Los cuadros: cada necesidad con un número, una palabra que dice si está bien o mal, y qué significa al tocarla.
  const tiles = livingTiles([LIFE.hp(h.hp / h.max, ga), LIFE.food(n.hunger, ga), LIFE.nrg(n.energy, ga), LIFE.sleep(n.sleep ?? 1, ga, brain.asleep), LIFE.wind(n), sp.thirstDays ? LIFE.water(n.thirst ?? 1, ga) : null,
    social(sp) ? ['pals', 'Compañía', n.social ?? 1, (n.social ?? 1) < 0.45 ? '#e08a5d' : '#7ac08a', v => v >= 0.7 ? ga('Acompañado', 'Acompañada') : v >= 0.45 ? ga('Medio solo', 'Medio sola') : ga('Solo', 'Sola')] : null, LIFE.fat(n.fat ?? 0, ga), coldBlooded(spId) ? heatTile(brain, ga) : feelsHeat(spId) ? heatCell(grid, spId, brain, world.get(e, 'Position'), clock.hour, ga) : null, lifeTile(spId, e, a.ticks, a.max, ga, { young: !grown }), calmTile(vitalOf(world, e)?.stress ?? 0, ga, whyTense(vitalOf(world, e), female))],
  { ...MEANS, warm: HEAT_MEANS });
  // Las secciones: una línea de resumen siempre a la vista; se abren al tocarlas (y se recuerda cuáles quedaron abiertas).
  const say = voiceThought(world, { e }, clock.tick) || waveThought(world, grid, e, clock.tick) || shipThought(world, grid, e, clock.tick, female) || risenThought(world, e, clock.tick, female) || luckThought(world, e, clock.tick, female) || thoughtE(world, e, clock.tick), plan = planText(brain, clock.tick), wants = brainWants(brain), social2 = petText(world, e) ? [petText(world, e), kithText(world, e, clock.tick)].filter(Boolean).join(' ') : socialText(world, e, clock.tick), warren = warrenText(world, e, clock.tick) || denText(world, grid, e, clock.tick) || bearDenText(world, grid, e), own = killText(world, brain, world.get(e, 'Position').x, world.get(e, 'Position').y, clock.tick, female);
  const cue = brain.hes && !brain.hes.cower && clock.tick < brain.hes.until ? 'duda entre dos cosas' : brain.air ? world.get(selected, 'Brain')?.mutant?.human ? 'levanta la nariz y huele el viento' : 'levanta el hocico y huele el viento' : brain.job?.type === 'Track' ? 'va con la nariz al suelo, siguiendo el rastro' : '';
  const sight = Math.round(sightOf(world, e, mind));
  const secs = [
    zombieSec(e, female), toxSec(e, female), plagueSec(e, female), moodSec(e, female, rows('info', lifeText(world, e, clock.tick)), felt),
    thinkSec({ say, plan, wants, cue, learnt: lessonsText(brain, clock.tick), more: itchRow(brain.morph ? null : brain.mutant && brain.eth) + voiceRows({ e }) }),
    backSec(e, female), luckSec(e), radSec(g.mut, h.scar, female),
    social2 || warren ? sec('grupo', 'Su grupo', (social2 || warren).split(/[:.]/)[0], `${rows('pals', social2)}${rows('home', warren)}`) : null,
    foodSec(brain, spId, own),
    own ? null : homeSec(spId, brain, world.get(e, 'Position'), e),
    sec('como', 'Cómo es', traits, poles(mind, ga) + driftRows([waysText(brain, female, clock.tick), driftText(brain, female)].filter(Boolean).join('; '))),
    mettleSec(e, female), organSec(spId, e),
    sensesSec({ sight, front: hunter(sp), night: clock.isNight && !sp.nocturnal, ear: Math.round(hearRange(world, e, 7, mind)), nose: NOSE[spId], mem, extra: noseLine(brain, spId, world.get(e, 'Position')), map: mapList(brain, world.get(e, 'Position'), spId) }),
    sec('vida', 'Su vida', `${days(a.ticks)} de ${days(a.max)} días · ${kidsText(fam.children).toLowerCase()}`,
      `${lifeRows(spId, e, a.ticks, a.max)}${row('egg', kidsText(fam.children))}${inv ? head('Lleva encima') + (Object.values(inv.items).some(n => n > 0) ? thingChips(Object.keys(inv.items).filter(k => inv.items[k] > 0), k => inv.items[k]) : row('sack', 'Nada')) + row('info', `Puede llevar hasta ${inv.cap}`) : ''}
      ${head('Lo que heredó de sus padres')}${gene('Velocidad', g.speed)}${gene('Resistencia', g.stamina)}${gene('Tamaño', g.size)}${gene('Fertilidad', g.fertility)}<p class="note">La raya del medio es lo normal en su especie.</p>${rows('gene', bloodText(spId, g, fam))}`),
  ].filter(Boolean);
  setPanel(el, {
    being: true, img: animalPic(e), whole: wholeOf(e), top: voiceTop({ e }), title: displayName(world, e), sub: brain.mutant?.who ? `Era ${brain.mutant.who.name} · ${kinWord({ ...brain.mutant.who, fem: sex !== 'Macho' }).replace(/^una? /, '')} · ${daysOld(a.ticks)}` : `${sex} · ${stage} · ${daysOld(a.ticks)} · generación ${fam.generation}`,
    tags,
    act: `${taskName(world, e) ? `<b>${taskName(world, e)}</b> · ` : ''}${world.get(e, 'Brain').label}${stateLine ? `<small>${stateLine}</small>` : ''}`,
    tiles, secs,
  });
}

// ---- bucle de juego: ticks fijos de simulación, dibujo a la tasa de la pantalla ----
const pace = new Pace();                                              // cuánto simular y cuánto dibujar por cuadro, y la velocidad real (core/pace.js)
// Cuántos cuadros se dibujan. El dibujo es lo que más trabajo le da al aparato y lo que lo calienta: una pantalla de 120 Hz pide el doble
// que una de 60 y casi no se nota. Se saltean cuadros enteros (uno de cada dos, de cada tres...), así el movimiento queda parejo. Con el
// mundo en pausa y sin tocar nada van 30; con el menú abierto, 15 si el mundo espera atrás. Al tocar o mover, vuelve enseguida.
const beats = new Float32Array(32); let beat = 0, beatAt = 0, beatMs = 0, skipped = 0, touchedAt = 0, usedAt = 0, paceAt = 0;
for (const k of ['pointerdown', 'pointermove', 'wheel', 'keydown', 'touchmove']) addEventListener(k, () => { touchedAt = performance.now(); if (k !== 'pointermove' || dragging) usedAt = touchedAt; }, { passive: true, capture: true });   // usedAt: tocó o arrastró, no solo pasó el mouse por encima
function wantFps(now) {
  const top = settings.fps || Infinity;
  if (menu.isOpen) return Math.min(top, menu.covers ? [0, 12, 3][menu.covers] : menu.atHome ? 30 : 15);   // al armar un mundo nuevo, el fondo le deja el lugar al mapa
  return clock.speed || held || panKeys.size || now - touchedAt < 1500 ? top : Math.min(top, 30);
}
function skipFrame(now) {
  if (beatAt) beats[beat++ % beats.length] = now - beatAt;
  beatAt = now;
  if (beat < beats.length) return false;
  const pulse = [...beats].sort((a, b) => a - b)[8], hz = 1000 / Math.max(1, pulse);   // el ritmo de la pantalla, sin contar los cuadros que se atrasaron
  const every = Math.floor(hz / wantFps(now) + 0.1); beatMs = every > 1 ? pulse * every : 0;
  if (++skipped < every) return true;
  skipped = 0; return false;
}
// Pasó algo grande: si en Opciones pidió frenar o pausar, el mundo se frena en ese mismo paso. Lo que provocó quien juega no lo frena (ya lo
// está mirando), y dos seguidos de la misma clase cuentan como uno: un incendio no para el mundo por cada casa.
let godAt = -1e9; const heeded = {};
function heed() {
  const e = takeAlert(); if (!e || settings.onBig === 'go' || !playing || menu.isOpen || meter.busy) return false;
  const tick = clock.tick, near = tick - (heeded[e.k] ?? -1e9) < TICKS_PER_DAY / 4 && tick >= heeded[e.k]; heeded[e.k] = tick;
  const to = settings.onBig === 'pause' ? 0 : 1, was = clock.speed;
  if (near || was <= to || (tick >= godAt && tick - godAt < TICKS_PER_DAY / 12)) return false;
  stopFor = e; tools.setSpeed(to); stopFor = null; sound.chime(false); seenLog = village?.log?.at(-1) ?? null;   // ya lo dice el cartel
  return true;
}
let stopFor = null;
const slices = new Slices(clock, worldStep);
{ const end = slices.finish.bind(slices); slices.finish = () => { const was = simming; simming = true; try { return end(); } finally { simming = was; } }; }   // terminar un paso a medias también es simular: sus avisos no salen sobre un menú
for (const k of ['pointerdown', 'pointerup', 'click', 'dblclick', 'contextmenu', 'keydown', 'change']) addEventListener(k, () => { slices.finish(); half = null; }, true);   // quien juega va a tocar algo: el paso a medias se termina antes
let last = performance.now(), uiTimer = 0, followAt = 0;
const setText = (id, text) => { const el = $(id); if (el._t !== text) { el._t = text; el.textContent = text; } };   // solo si cambió: escribir lo mismo rehace la página
function frame(now) {
  requestAnimationFrame(frame);                                          // se pide al principio: si algo falla en este cuadro, el juego sigue en el que viene
  meter.beat(now);
  if (skipFrame(now)) return;
  startFrame(); const w0 = performance.now();
  if (!menu.isOpen && clock.speed) watchSpeed(now - last);
  const step = now - last;
  const ticks = menu.isOpen && !(menu.atHome && wild) ? 0 : clock.advance(now - last);   // con el menú abierto el mundo espera (el de muestra, sin partida, sí vive)
  last = now;
  if (terrainDirty) { slices.finish(); terrainDirty = false; const dry = tool.brush === 'raise' ? landTiles() : 0, land = newLand(tool.brush), had = land ? land() : 0; classify(map, params.sea); if (dry) { feats.did('tierra', landTiles() - dry); lookFeats(); } if (land?.() > had) painted(tool.brush); map.version = (map.version ?? 0) + 1; heightsDue = true; syncGround(map, params.sea, grid); plantTrees(grid); terrainChanged(grid, world); bareRock(grid); growCacti(grid); if (tool.brush === 'waste') witherPainted(grid); if (tool.brush === 'frost') freeze(grid); if (tool.brush === 'icesea' && grid.critterState) freezeSea(grid, Math.random, clock.tick, grid.critterState, 4, false, true); noOverlap(grid, world, clock.tick); if (lastPaint != null && playing) { shaped({ grid }, tool.brush, lastPaint); lookFeats(); } lastPaint = null; hoverAgain?.(); showStats(); }
  if (natureDirty) { slices.finish(); natureDirty = false; noOverlap(grid, world, clock.tick); }
  if (heightsDue && now - heightsAt > 500) { heightsDue = false; heightsAt = now; raiseHeights(grid, params.sea); syncGround(map, params.sea, grid); }   // las cuestas y paredones, a lo sumo dos veces por segundo mientras se pinta
  // Cada sistema ve cada tick (los que corren cada N ticks no se saltean). Si el equipo no llega (x10 en un mundo lleno), se
  // deja para después en vez de trabar la pantalla: el mundo avanza un poco más lento, y al lado del reloj dice a cuánto va.
  const t0 = performance.now();
  simming = true;
  const plan = pace.plan(clock.speed), runs = clock.speed > 0 && !menu.isOpen; let done = 0;
  if (clock.speed < MAX_SPEED) {                                                // un pedazo del paso por cuadro: así ninguno tarda más que los otros
    if (!clock.speed || (menu.isOpen && !(menu.atHome && wild))) slices.finish();
    else { done = slices.run(ticks, step, !!held || !!grid.tornados?.length, heed, clock.speed <= 1 && !(relaying && relay.most > 4) ? 0 : relaying ? Math.max(relay.room(frameTime(now), behind()), slices.least(frameTime(now))) : clock.speed > 3 ? pace.room(relay.fit) : 0); pace.ran(t0, performance.now() - t0, done, plan); }
  } else if (slices.finish(), clock.lag = clock.queue = 0, plan.duty === 1 || pace.mayRun(t0)) { while (done < ticks) { clock.step(); simulate(); done++; if (heed() || performance.now() - t0 > plan.ms) break; } pace.ran(t0, performance.now() - t0, done, plan); }
  simming = false; const simMs = simSpent = performance.now() - t0; let drawMs = 0;
  if (runs) pace.measure(t0);
  if (now - paceAt > 700 || !runs) { paceAt = now; setText('paceTxt', runs ? pace.text(clock.speed) : ''); }
  setText('dateTxt', yearDay(clock.tick)); setText('hourTxt', ` · ${hourText(clock.tick)}`); setText('hourLow', hourText(clock.tick));   // en el celular la hora va abajo
  setText('seasonTxt', grid?.weather === 'rain' ? 'Llueve' : grid?.sun && !clock.isNight ? 'Sol fuerte' : grid?.hot ? 'Hace calor' : 'Despejado');
  const wx = grid?.weather === 'rain' ? 'rain' : grid?.sun && !clock.isNight ? 'sun' : '';   // lluvia o sol fuerte: icono pixel junto al reloj
  if ($('wx').dataset.w !== wx) { $('wx').dataset.w = wx; $('wx').hidden = !wx; if (wx) { $('wx').src = wx === 'sun' ? landIcon(wx) : iconURL(wx); $('wx').title = wx === 'rain' ? 'Lluvia' : 'Sol fuerte'; } }
  showFeat(step);
  if (now - uiTimer > 200) { uiTimer = now; checkNews(); showPanel(); annals.draw(); kinTree.draw(); }
  if (playing) arenaHud.draw(world, grid, clock.tick);
  if (menu.atHome) homeView(now);
  if (held) holdStep(step);
  if (!runs || pace.mayDraw(t0, plan, !!held || panKeys.size > 0 || now - usedAt < 400)) { const d0 = performance.now(); followStep(d0 - followAt); followAt = d0; relaying = relay.look(now, frameTime(now), simMs, runs && behind(), step, runs && clock.speed > 3 && behind()) && gpuOn && clock.speed < MAX_SPEED && !held && relayPref; draw(relaying); drawMs = performance.now() - d0; pace.drew(t0, drawMs); }
  sound.update({ world, grid, map, clock, village, cam, vw: viewW, vh: viewH, selected, thing, menu: menu.isOpen, home: menu.atHome });
  const work = relay.worked = performance.now() - w0; if (runs) endFrame(work); meter.frame(now, simMs, drawMs, work);
}

// ---- entrada ----
const PHONE = matchMedia('(max-width:700px),(max-height:520px)');
let dragging = false, lastPt = null, moved = 0, lastTile = null, missed = null;
// Táctil: dos dedos acercan y mueven el mapa (pellizco); tocar muestra la casilla.
const touchPts = new Map();
let pinch = null, tipTimer = 0;
const pinchOf = () => { const [a, b] = [...touchPts.values()]; return { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; };
// Safari en iPhone: que el pellizco mueva el mapa del juego y no agrande la página entera.
for (const ev of ['gesturestart', 'gesturechange']) document.addEventListener(ev, e => e.preventDefault(), { passive: false });
stage.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
function flashInfo() { $('info').classList.add('on'); clearTimeout(tipTimer); tipTimer = setTimeout(() => $('info').classList.remove('on'), 3500); }
// El texto de la casilla se actualiza con demora y queda al salir. El pincel sigue el puntero en el momento.
let brushPoint = null, aimTimer = 0;
function clearAim() {
  if (brushPoint) { brushPoint = null; topKey = ''; }
  clearTimeout(aimTimer);
}
function aimAt(e) {
  if (!hasPreview(tool)) return;
  clearTimeout(aimTimer);
  brushPoint = [e.offsetX, e.offsetY]; topKey = '';
}
// Con el dedo, lo que se pone de a uno primero se acomoda (v952): la obra elegida queda marcada en el mapa, se arrastra o se toca otro lugar, y recién con
// «Poner» se hace. Arrastrando afuera de la marca se mueve el mapa. Con el mouse sigue como siempre: se ve debajo del puntero y un clic la pone.
// ghost: { x, y, f }, la casilla (con decimales mientras se arrastra) y lo último que se supo de ese lugar. ghostBy: este toque es para acomodar; grab: desde dónde se la agarró.
let ghost = null, ghostBy = false, grab = null, byTouch = matchMedia('(pointer:coarse)').matches;
document.addEventListener('pointerdown', e => { byTouch = e.pointerType !== 'mouse'; }, true);
const ghostAt = () => [(Math.floor(ghost.x) + 0.5) * TILE * cam.z + cam.x, (Math.floor(ghost.y) + 0.5) * TILE * cam.z + cam.y];
function moveGhost(x, y) { ghost = { x: Math.max(0, Math.min(grid.w - 0.01, x)), y: Math.max(0, Math.min(grid.h - 0.01, y)), f: null }; topKey = ''; }
// Recién elegida: en el medio de la pantalla, o en el lugar más cercano donde entra.
function newGhost() {
  const had = !!ghost; ghost = putAt = null; ghostBy = false; grab = null;
  if (byTouch && placed(tool) && playing) {
    const [cx, cy] = tileAt(viewW / 2, viewH * 0.42), town = townToBuild(), w = town && scoped(world, town.id ?? 0); let best = [cx, cy], bd = 1e9;
    const t = TILE * cam.z, rx = Math.min(14, Math.floor(viewW / 2 / t)), ry = Math.min(14, Math.floor(viewH * 0.3 / t)), seen = f => f.ok && f.x * t + cam.x > 4 && (f.x + f.w) * t + cam.x < viewW - 4;   // que se vea entera
    if (town && tool.ice !== 'skinBoat') for (let dy = -ry; dy <= ry; dy++) for (let dx = -rx; dx <= rx; dx++) {   // (el bote ya busca solo el borde más cercano)
      const d = Math.hypot(dx, dy); if (d < bd && grid.inside(cx + dx, cy + dy) && seen(footprint(w, grid, tool, town, cx + dx, cy + dy, instant()))) { bd = d; best = [cx + dx, cy + dy]; }
    }
    moveGhost(best[0] + 0.5, best[1] + 0.5);
  }
  if (had || ghost) { topKey = ''; syncGhost(); }
}
// El botón. ok: entra ahí; done: se acaba de poner.
function syncGhost() {
  const b = $('place'), on = !!ghost && playing, done = on && !!putAt, ok = on && !done && !!ghost.f?.ok;
  if (b.hidden === on) { b.hidden = !on; document.body.classList.toggle('placing', on); }
  if (!on) return;
  const text = done ? 'Listo' : ok || !ghost.f ? 'Poner' : 'No entra';
  if (b.textContent !== text) b.textContent = text;
  if (b.getAttribute('aria-disabled') !== String(!ok)) b.setAttribute('aria-disabled', !ok);
}
$('place').addEventListener('click', () => { if (ghost && !putAt) strokeAt(...ghostAt(), true); });   // si no entra, el aviso dice por qué
// ¿El dedo cayó sobre la marca? Con aire alrededor: de lejos es más chica que un dedo.
function onGhost(sx, sy) {
  const t = TILE * cam.z, a = ghost.f ?? { x: Math.floor(ghost.x), y: Math.floor(ghost.y), w: 1, h: 1 }, l = cam.x + a.x * t, u = cam.y + a.y * t, px = Math.max(10, (48 - a.w * t) / 2), py = Math.max(10, (48 - a.h * t) / 2);
  return sx >= l - px && sx <= l + a.w * t + px && sy >= u - py && sy <= u + a.h * t + py;
}
stage.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') clearAim(); });
stage.addEventListener('pointerover', e => { if (e.target !== cv && e.target !== stage) clearAim(); });
window.addEventListener('blur', clearAim);
stage.addEventListener('pointerdown', e => {
  clearAim(); ghostBy = false; grab = null;
  if (e.button === 2) return;                                       // el clic derecho no hace nada
  if (e.pointerType !== 'mouse') {
    touchPts.set(e.pointerId, [e.offsetX, e.offsetY]);
    if (touchPts.size >= 2) {                                       // segundo dedo: deja de pintar y pasa a pellizco
      dropWaiting(); dragging = false; release();
      if (touchPts.size === 2) { stage.setPointerCapture(e.pointerId); pinch = pinchOf(); }
      return;
    }
  }
  stage.setPointerCapture(e.pointerId);
  dragging = true; moved = 0; missed = null; lastPt = [e.offsetX, e.offsetY];
  if (e.pointerType !== 'mouse') showInfo(e.offsetX, e.offsetY, true);
  if (e.button === 1) e.preventDefault();
  panOnly = e.button === 1 || closeSheets();                        // botón del medio: mueve el mapa con cualquier herramienta
  if (!panOnly && tool.god === 'hand') { reach(e); return; }        // la mano: agarra al que está debajo; en un lugar vacío, mueve el mapa
  if (panOnly || tool.id === 'move' || isDrop(tool)) return;        // los animales y volcanes se sueltan al levantar (si arrastrás, movés el mapa)
  if (e.pointerType !== 'mouse' && placed(tool)) {
    if (!ghost) moveGhost(...worldAt(e.offsetX, e.offsetY));
    ghostBy = true; if (onGhost(e.offsetX, e.offsetY)) { const [x, y] = worldAt(e.offsetX, e.offsetY); grab = [ghost.x - x, ghost.y - y]; }
    return;
  }
  if (ghost) { ghost = null; syncGhost(); }
  aimAt(e);
  if (e.pointerType === 'mouse') { strokeAt(e.offsetX, e.offsetY, true); return; }
  const at = [e.offsetX, e.offsetY];                                // dedo: espera un instante por si viene un segundo dedo a mover el mapa
  waiting = { at, timer: setTimeout(startStroke, 110) };
});
// Herramientas que sueltan una cosa por toque; las demás pintan mientras arrastrás.
const isDrop = t => !!(t.spawn || t.god || (t.bug && t.bug !== 'flowers'));
let waiting = null, panOnly = false;
function startStroke() { if (!waiting) return; slices.finish(); clearTimeout(waiting.timer); const { at } = waiting; waiting = null; strokeAt(...at, true); }
function dropWaiting() { if (waiting) clearTimeout(waiting.timer); waiting = null; }
function strokeAt(x, y, first) {
  slices.finish();
  if (first && placed(tool)) {                                      // una por toque: si quedó puesta, la marca sigue ahí sin decir que estorba
    const sig = () => `${grid.buildVersion}|${grid.planList.length}|${world.nextId}`, was = sig(), [tx, ty] = tileAt(x, y), f = grid.inside(tx, ty) && footHere(tx, ty);
    lastTile = null; if (tool.work) raceWorkAt(x, y); else if (tool.ice) iceWorkAt(x, y); else buildAt(x, y);
    if (sig() !== was && f) putAt = { at: `${tool.id}|${tx}|${ty}`, f };
    footAt.key = ''; topKey = ''; return;
  }
  if (tool.brush) { if (first && playing) strokeStart(map); paintAt(x, y); }
  else if (tool.nature) { if (first) lastTile = null; natureTool(x, y, first); }
  else if (tool.zone) zoneAt(x, y);
  else if (placed(tool)) return;
  else if (tool.build || tool.erase) { if (first) lastTile = null; buildAt(x, y); }
  else if (tool.bug) bugTool(x, y, first);
}
// La mano: el que está debajo del dedo queda apuntado (o: quién; up: si ya lo levantó) y se levanta apenas se arrastra o se
// mantiene apretado. Sigue al puntero en cada cuadro, también en pausa; cerca del borde de la pantalla el mapa se corre solo.
let held = null;
function reach(e) {
  const take = t => grabbable(world, grid, t.k === 'critter' ? { c: t.o } : t.k === 'bug' ? { b: t.o } : { e: t.e });
  const t = beingAt(e.offsetX, e.offsetY, e.pointerType !== 'mouse', t => (t.k ? t.k === 'critter' || t.k === 'bug' : world.has(t.e, 'Mover') && world.has(t.e, 'Health')) && !!take(t)), best = t && take(t);
  if (best) held = { o: best, up: false, x: e.offsetX, y: e.offsetY, t: 0, rise: e.pointerType === 'mouse' ? 0 : 46 };
}
function holdStep(ms) {
  const { o } = held;
  if (o.e != null ? !world.has(o.e, 'Mover') : (o.c ?? o.b).gone) { held = null; handCursor(); return; }   // se murió en el aire, o se cargó otro mundo
  held.t += ms;
  if (!held.up) {
    if (moved < 5 && held.t < 260) return;
    held.up = true; handCursor(); if (playing && (o.e != null ? world.get(o.e, 'Mover') : o.c ?? o.b)?.aloft?.by === 'nave') feats.did('navemano'); if (playing) lifted(deedWorld(), o); lift(world, grid, o); turnTurtle(o.c); lookFeats();
    selected = null; thing = null; chase.stop(); showPanel();          // sin ficha ni carteles encima mientras lo lleva
  }
  const edge = 46, v = ms * 0.45, px = held.x < edge ? v : held.x > viewW - edge ? -v : 0, py = held.y < edge ? v : held.y > viewH - edge ? -v : 0;
  if (px || py) cam.pan(px, py);
  carry(world, grid, o, ...worldAt(held.x, held.y - held.rise));
}
// Si la tortuga está patas para arriba, la da vuelta: alcanza con tocarla o con levantarla.
function turnTurtle(c) { if (giveHand(c)) { feats.did('tortuga'); lookFeats(); } }
function release() {
  const h = held; held = null;
  if (!h?.up) return false;
  handCursor();
  if (playing) { deedDone(deedWorld(), h.o); lookFeats(); }
  letGo(world, grid, h.o, !clock.speed);
  if (h.o.e != null) {
    const p = world.get(h.o.e, 'Position'), sp = world.get(h.o.e, 'Species').id;
    const on = landedOn(grid, Math.floor(p.x), Math.floor(p.y)); if (!(on === 'water' && SPECIES[sp].mutant)) fellOn(on, displayName(world, h.o.e));   // un mutante nada: no se ahoga
    if (SPECIES[sp].tameable && !world.has(h.o.e, 'Livestock') && penOf(grid, p) >= 0) world.add(h.o.e, 'Livestock', { milk: 0, led: false, penned: true });
  }
  return true;
}
const handCursor = () => { stage.style.cursor = tool.id !== 'hand' ? hasPreview(tool) || tool.spawn || tool.bug || tool.god ? 'crosshair' : '' : held?.up ? 'none' : `url(${landIcon('handOpen')}) 18 30, grab`; };
// Celular: tocar el mapa cierra el cajón o el Historial que esté abierto, sin hacer nada más.
function closeSheets() {
  if (!PHONE.matches) return false;
  const open = tools.isOpen || annals.isOpen || kinTree.isOpen;
  if (open) { tools.close(); closeSides(); }
  return open;
}
// Modo Dios: levantar un volcán o hacer que el más cercano entre en erupción.
const POUR_TOOLS = new Set(['fire', 'lava', 'water']);
const BOMB_TOOLS = new Set(['dynamite', 'bomb', 'nuke', 'meteor', 'shower']);
const omenOn = (o, what) => { const p = o.e != null ? world.get(o.e, 'Position') : o.c ?? o.b; if (p) omen(what, p.x, p.y, o.e ?? null); };
const omen = (what, x, y, e = null) => { if (village && !grid.arena) { deed(world, village, what, x, y, e, clock.tick); famed(); } };   // lo que hacés, a los ojos de los que están cerca (world/faith.js)
function useGod(sx, sy, touch) {
  const [tx, ty] = tileAt(sx, sy), [wx, wy] = worldAt(sx, sy);
  godAt = clock.tick;
  if (tool.god === 'whisper') { whisperAt(sx, sy, touch); return; }
  if (tool.god === 'hand') { selectAt(sx, sy, touch); if (thing?.k === 'critter') { turnTurtle(thing.o); if (thing.o.tip && !clock.speed) onItsFeet(thing.o); } return; }   // un toque sin arrastrar: su ficha
  if (tool.god === 'rain') { toast({ rain: 'Empieza a llover en todo el mundo', snow: 'Empieza a nevar en todo el mundo', clear: 'El cielo se despeja' }[toggleRain(grid)]); return; }
  if (tool.god === 'sun') { const on = toggleSun(grid, clock.tick); if (on) { feats.did('sol'); lookFeats(); } toast(on ? (clock.isNight ? 'Mañana sale un sol fuerte en todo el mundo' : 'Sale un sol fuerte en todo el mundo') : 'El sol afloja'); return; }
  if (tool.god === 'balance') {                                        // vale en cualquier lado; se suelta sola, que otro toque se llevaría a la mitad de la mitad
    if (!clock.speed) { toast('Con el juego en pausa la balanza no se mueve: sacá la pausa'); return; }
    const n = tipBalance(world, grid, rng, wx, wy, Math.min(10, clock.speed));
    if (!n) return;
    feats.did('balanza'); lookFeats();
    toast(takenText(n) ? `La balanza se lleva a la mitad: ${takenText(n)}` : 'No queda nadie a quien llevarse', 5000);
    tools.pick('move'); return;
  }
  if (tool.god === 'mutagen') { mutateAt(sx, sy, touch); return; }
  if (tool.god === 'rewind') { rewindAt(sx, sy, touch); return; }
  if (tool.god === 'antidote') { antidoteAt(sx, sy, touch); return; }
  if (tool.god === 'immune') { immuneAt(sx, sy, touch); return; }
  if (tool.god === 'zombie') { zombieAt(sx, sy, touch); return; }
  if (tool.god === 'plague') { infectAt(sx, sy, touch); return; }
  if (tool.god === 'bless' || tool.god === 'curse') { markAt(sx, sy, touch, tool.god === 'bless' ? 1 : -1); return; }
  if (tool.god === 'revive') { reviveAt(sx, sy, touch); return; }
  if (!grid.inside(tx, ty)) return;
  if (POUR_TOOLS.has(tool.god) || tool.god === 'quake') { feats.did('echa_' + tool.god); lookFeats(); }
  if (tool.god === 'ship') {
    slices.finish(); const r = callShip(grid, wx, wy, clock.tick, rng); if (r === 'come' && !grid.arena) { feats.did('nave'); lookFeats(); }
    toast(!clock.speed ? 'Sacá la pausa para que la nave nodriza se mueva' : { come: 'Baja una nave nodriza: viene a mirar, y a llevarse a alguien por un rato', called: 'La nave nodriza va para ahí', going: 'La nave nodriza se está yendo: esperá un momento' }[r], 3500); return;
  }
  const over = tool.god === 'bolt' || BOMB_TOOLS.has(tool.god) ? shipAt(grid, wx, wy) : null, hit = tool.god === 'bolt' ? over : null;
  if (hit) {                                                             // el rayo le pega a la nave: suelta a los que tiene
    slices.finish(); const n = shipHit(world, grid, hit, clock.tick); grid.bolt = { i: Math.min(grid.h - 1, Math.max(0, Math.floor(hit.y - hit.z))) * grid.w + Math.floor(hit.x), x: hit.x, y: hit.y - hit.z, t: null, wet: false };
    if (n) { feats.did('navesuelta'); lookFeats(); } return;
  }
  if (tool.god === 'bolt') {
    const aim = boltAim(deedWorld(), wx, wy), hit = strike(world, grid, rng, clock.tick, wx, wy); if (grid.bolt) grid.bolt.told = 1; omen('bolt', wx, wy);
    if (hit?.kind === 'tree') feats.did('rayo');
    boltFell(deedWorld(), aim); lookFeats();
  } else if (tool.god === 'tornado') { newTornado(grid, wx, wy, clock.tick, rng); omen('tornado', wx, wy); }
  else if (BOMB_TOOLS.has(tool.god)) {
    if (over && over.s !== 'fall') { const n = grid.falling?.length ?? 0; drop(grid, tool.god, over.x, over.y, clock.tick, rng); if (tool.god !== 'nuke' && grid.falling[n]) grid.falling[n].on = over; }   // encima de la nave: explota ahí arriba (la gigante, debajo)
    else drop(grid, tool.god, wx, wy, clock.tick, rng);
    omen(tool.god, wx, wy);
    if (tool.god === 'meteor' || tool.god === 'shower') { feats.did('meteoro'); lookFeats(); } }
  else if (POUR_TOOLS.has(tool.god)) { pour(grid, tool.god, wx, wy, clock.tick, rng); omen(tool.god, wx, wy); }
  else if (tool.god === 'quake') { startQuake(world, grid, wx, wy, clock.tick, rng); omen('quake', wx, wy); }
  else if (tool.god === 'wave') {
    slices.finish(); if (grid.arena && !grid.lakes) initLakes(grid);      // en una pelea no hace falta saber qué es mar hasta ahora
    const V = startWave(grid, wx, wy, clock.tick, rng);
    if (!V || V === 'ya') { toast(V ? 'El mar todavía no se calmó: esperá a que pase esta ola' : grid.arena ? 'La gran ola rompe contra una costa, y acá es todo mar abierto' : 'La gran ola sale del mar: tocá cerca de una costa', 3500); return; }
    omen('wave', wx, wy); feats.did('ola'); lookFeats(); if (!clock.speed) toast('Sacá la pausa para ver venir la gran ola', 3500); else toast('El mar se está retirando…', 3500);
  }
  else if (tool.god === 'volcano') {
    const v = addVolcano(grid, map, params.sea, tx, ty);
    if (!v) { toast('Ahí no entra un volcán: muy cerca del borde o de otro volcán'); return; }
    terrainDirty = true; burst(tx + 0.5, ty, 'bigsmoke'); omen('volcano', wx, wy);
    toast(`Se levantó el ${v.name}: un volcán dormido. Con Erupción lo despertás`, 3500);
  } else {
    const v = nearestVolcano(grid, tx, ty, 30);
    if (!v) { toast('No hay ningún volcán cerca: levantá uno con la herramienta Volcán'); return; }
    if (!triggerEruption(v, clock.tick)) toast(`El ${v.name} ya está en erupción`); else { omen('erupt', v.x, v.y); feats.did('erupcion'); lookFeats(); }
  }
}
// La bendición y la maldición: hay que tocar a alguien. Vale para todos, también los insectos.
function markAt(sx, sy, touch, v) {
  const o = touched(sx, sy, touch);
  if (!o) { toast(v > 0 ? 'Tocá a alguien para bendecirlo: una persona, un animal o un insecto' : 'Tocá a alguien para maldecirlo: una persona, un animal o un insecto'); return; }
  const name = touchedName(o);
  const r = bless(world, grid, o, v, clock.tick), H = o.e != null ? world.get(o.e, 'Brain') : o.c ?? o.b, z = H?.mad?.z || H?.zv;
  if (r === 'ok' && !grid.arena) { feats.did(v > 0 ? 'bendice' : 'maldice'); omenOn(o, v > 0 ? 'bless' : 'curse'); }
  toast(r === 'nada' ? 'Ese no tiene mente propia: la suerte no le cambia nada' : r === 'libre' ? (v > 0 ? `${name}: se le fue la maldición` : `${name}: se le fue la bendición`) : r === 'ya' ? (v > 0 ? `${name}: ya tiene la bendición` : `${name}: ya tiene la maldición`)
    : v > 0 && z ? `${name}: con la bendición, pero no le cura el virus zombie. Para eso está el Antídoto`
    : v > 0 ? `${name}: con la bendición. Va a vivir más sano y con más suerte` : `${name}: con la maldición. Va a vivir enfermizo y con mala suerte`, 3500);
}
// Revivir: hay que tocar un cuerpo o una tumba (world/revive.js).
function reviveAt(sx, sy, touch) {
  const t = beingAt(sx, sy, touch, t => !!deadAt(world, t)), d = deadAt(world, t);
  if (!d) { const o = touched(sx, sy, touch); toast(o ? `${touchedName(o)}: no hace falta, todavía vive` : 'Tocá un cuerpo o una tumba para traer de vuelta al que murió', 3500); return; }
  if (!d.soul) { toast(d.tomb ? 'Esa tumba es de hace mucho: ya no queda nada de quién era' : 'Ya no queda nada de quién era', 3500); return; }
  slices.finish();
  if (grid.arena) {
    const f = arenaGod.back(world, grid, grid.arena, d, clock.tick, KIT); if (!f) { toast('Ese no era de la pelea: no se puede traer de vuelta'); return; }
    toast(`${touchedName(f.c ? { c: f.c } : { e: f.e })} volvió de la muerte, y sigue peleando por el bando ${SIDES[f.side].name.toLowerCase()}`, 4000); pickFighter(f); return;
  }
  const last = d.soul.e != null && lastOfLine(stats, d.soul.e);            // no quedaba nadie vivo de su familia
  const o = revive(world, grid, village, d, clock.tick); resettle(); const person = o.e != null && world.has(o.e, 'Person'), name = touchedName(o);
  omenOn(o, 'revive'); feats.did('revive'); if (person && last) feats.did('ultimorama'); if (person && titlesOf(world, o.e).length) feats.did('leyenda'); lookFeats();
  if (person) note1(`${name} volvió de la muerte`);
  toast(person ? `${name} volvió de la muerte. Se acuerda de todo` : `${name}: respira otra vez. Se acuerda de todo`, 4000);
  selected = o.e ?? null; thing = o.c ? { k: 'critter', o: o.c } : null; showPanel(); chosen();
}
// Una noticia del mundo que sale de un toque, fuera del paso.
function note1(text) { if (village) (village.log ??= []).push({ day: clock.day, text, w: 1 }); }
// A quién tocó un poder que va sobre un ser vivo: { e }, { c } o { b }, y cómo se llama.
function touched(sx, sy, touch) {
  const take = t => grabbable(world, grid, t.k === 'critter' ? { c: t.o } : t.k === 'bug' ? { b: t.o } : { e: t.e });
  const t = beingAt(sx, sy, touch, t => (t.k ? t.k === 'critter' || t.k === 'bug' : world.has(t.e, 'Mover') && world.has(t.e, 'Health')) && !!take(t));
  return (t && take(t)) || null;
}
const wreckImg = o => wreckPic(o).toDataURL();   // los restos, para su ficha
const shipImgs = {}, shipImg = o => shipImgs[o.n] ??= shipPic(o.kind, o.n).toDataURL();   // la nave, para su ficha
const touchedName = o => (o.e != null ? displayName(world, o.e) : cap(SPECIES_NAMES.find(([k]) => k === (o.c ?? o.b).k)?.[1] ?? 'ese animal'));
// La enfermedad zombie: vale para todos, también los insectos. De ahí en más pasa de mordida en mordida.
function zombieAt(sx, sy, touch) {
  const o = touched(sx, sy, touch);
  if (!o) { toast('Tocá a una persona, un animal o un insecto para infectarlo'); return; }
  slices.finish(); const name = touchedName(o), f = grid.arena && fighterAt(o);
  toast({ ok: `${name}: tiene la infección zombie. En un rato se va a convertir`, ya: `${name}: ya tiene la infección zombie`, zombie: `${name}: ya es un zombie`, inmune: `${name}: es inmune al virus zombie: no se contagia`,
    chico: 'A los chicos de la gente la enfermedad zombie no los toca', nada: 'A ese no le hace nada' }[f ? arenaGod.giveZ(world, grid, f, clock.tick) : zombify(world, grid, o, clock.tick)], 3500);
}
// Inmunidad: el virus zombie no le hace nada, pero las mordidas lo lastiman igual (world/zombie.js).
function immuneAt(sx, sy, touch) {
  const o = touched(sx, sy, touch);
  if (!o) { toast('Tocá a una persona, un animal o un insecto para hacerlo inmune al virus zombie'); return; }
  slices.finish(); const name = touchedName(o), r = immunize(world, grid, o, clock.tick), p = o.e != null ? world.get(o.e, 'Position') : o.c ?? o.b;
  if (r === 'ok' || r === 'curado') burst(p.x, p.y - 0.3 - (p.z ?? 0), 'divine');
  toast({ ok: `${name}: es inmune al virus zombie. Igual lo pueden lastimar`, curado: `${name}: se le fue la infección y ahora es inmune al virus zombie`, libre: `${name}: ya no es inmune al virus zombie`,
    zombie: `${name}: ya es un zombie. Con el Antídoto vuelve a ser quien era, y queda inmune`, nada: 'A ese el virus zombie no le hace nada' }[r], 3500); showPanel();
}
// El Mutágeno: a algunas criaturas les cambia el cuerpo (world/mutagen.js).
function mutateAt(sx, sy, touch) {
  const o = touched(sx, sy, touch), who = mutantNames();
  if (!o) { toast(`Tocá a una criatura. Mutan: ${who}. A los demás los enferma`); return; }
  const f = grid.arena && fighterAt(o); slices.finish(); const name = touchedName(o), r = f ? arenaGod.morph(world, grid, f, clock.tick) : mutagen(world, grid, o, clock.tick);
  const o1 = o.c ?? o.b; if (r === 'ok' && o1 && !o1.kr) { if (thing?.o === o1) { thing = null; selected = o1.e; } if (chase.who === o1) chase.who = o1.e; }   // la lagartija ya es de los animales grandes
  toast({ ok: `${name}: el Mutágeno le está cambiando el cuerpo`, mutante: `${name}: ya mutó. Con el Antídoto vuelve a ser como antes`, ya: `${name}: todavía está cambiando`, cria: `${name}: todavía no nació. El Mutágeno no le hace nada hasta que nazca`,
    espera: `${name}: está esperando una cría. El Mutágeno no le hace nada hasta que nazca`, zombie: `${name}: con el virus zombie adentro, el Mutágeno no le hace nada`, enferma: `${name}: su cuerpo no puede mutar: el Mutágeno le dio una enfermedad. La cura es el Antídoto`, enfermo: `${name}: ya tiene la enfermedad del Mutágeno. La cura es el Antídoto`,
    agua: `${name}: todavía no se puede. Primero tiene que pisar tierra`, chico: 'A los chicos de esa raza el Mutágeno no los toca', nada: `${name}: el Mutágeno no le hace nada` }[r], 3500); showPanel();
}
// El Reloj: a la persona la lleva para atrás y al mono para adelante. Los dos terminan siendo neandertales (world/rewind.js).
function rewindAt(sx, sy, touch) {
  if (grid.arena) { toast('En el simulador de peleas el Reloj no anda'); return; }
  const o = touched(sx, sy, touch); if (!o) { toast('Tocá a una persona o a un mono. Los dos terminan siendo neandertales', 3500); return; }
  slices.finish(); const name = touchedName(o), r = rewind(world, grid, o, clock.tick), p = o.e != null ? world.get(o.e, 'Position') : o.c ?? o.b; resettle(); if (/^(atras|adelante|vuelve)$/.test(r)) burst(p.x, p.y - 0.3 - (p.z ?? 0), 'divine');
  toast({ atras: `${name}: el Reloj lo lleva para atrás. Se está haciendo neandertal`, adelante: `${name}: el Reloj lo lleva para adelante. Se está haciendo neandertal`, vuelve: `${name}: el Reloj le devuelve lo que era`, ya: `${name}: todavía está cambiando`, nacido: `${name}: nació neandertal. El Reloj no tiene a dónde llevarlo`,
    raza: `${name}: a las otras razas el Reloj no les hace nada`, mutante: `${name}: a los mutantes el Reloj no les hace nada`, zombie: `${name}: con el virus zombie adentro, el Reloj no le hace nada`, espera: `${name}: está esperando una cría. Hay que esperar a que nazca`, agua: `${name}: todavía no se puede. Primero tiene que pisar tierra`,
    chico: `${name}: es muy chico para vivir solo. Primero tiene que haber un neandertal grande que lo cuide`, upa: `${name}: va agarrado de su mamá. Cuando ande solo, sí`, nada: `${name}: el Reloj solo cambia a las personas y a los monos` }[r], 3500); showPanel();
}
// A qué pueblo va el que cambió. Los neandertales se juntan en el grupo que haya cerca; el primero elige un lugar lejos de los demás pueblos.
function settleTurned(e, race) {
  const p = world.get(e, 'Position'), tx = Math.floor(p.x), ty = Math.floor(p.y), had = world.get(e, 'Home'), far = v => Math.hypot(v.center[0] - tx, v.center[1] - ty), same = village ? allVillages(village).filter(v => v.center && (v.race ?? null) === race) : [];
  if (!race && had && same.some(v => (v.id ?? 0) === had.village)) return true;   // su pueblo sigue ahí
  const bag = world.get(e, 'Inventory'); let town = same.filter(v => far(v) < 70 && (race || (v === townFor(tx, ty) && joins(world, village, v, e, clock.tick))) && !!findPath(grid, tx, ty, ...v.center, { adjacent: true, maxNodes: 20000 })).sort((a, b) => far(a) - far(b))[0], born = false; if (had) { world.remove(e, 'Home'); }
  if (!town) {
    born = true; const others = village ? allVillages(village).filter(v => v.center) : [], apart = (x, y) => grid.passable(x, y) && others.every(v => Math.hypot(v.center[0] - x, v.center[1] - y) >= 18), at = nearestLand(grid, tx, ty, apart, 34) ?? [tx, ty];
    town = village ? newTown(...at, race) : firstTown(...at, race); if (!town) return false; if (!village.rivals) village.rivals = [];
  }
  assignHome(world, town, e); if (bag) world.add(e, 'Inventory', bag); if (born) { giveKit(world, town, e, clock.tick); toast(race ? `${nameOf(world, e)} es el primero de los suyos: va a buscar un lugar donde prender su fuego` : `${nameOf(world, e)} no tiene a dónde volver: empieza un pueblo nuevo`, 4500); }
  paintFactions(world, village); tools.refresh(); villagers = count('human'); return !race && !!had;
}
// El Antídoto: cura la gripe, la peste, la infección zombie, al zombie y al mutante. Si es varias cosas, un solo toque alcanza.
function antidoteAt(sx, sy, touch) {
  const o = touched(sx, sy, touch);
  if (!o) { toast('Tocá a un mutante, a un zombie, a un infectado o a alguien con gripe, peste o la enfermedad del Mutágeno para curarlo', 3500); return; }
  slices.finish(); const name = touchedName(o), b = o.e != null ? world.get(o.e, 'Brain') : o.c ?? o.b, sick = !!b?.zv && !b?.mad?.z, f = grid.arena && fighterAt(o), r = f ? arenaGod.antidote(world, grid, f, clock.tick, grid.arena, KIT) : antidote(o);
  toast({ z: sick ? `${name}: se le fue la infección zombie, y queda inmune` : `${name}: ya no es un zombie. Se acuerda de todo, y queda inmune`, m: `${name}: el Antídoto le está sacando la mutación`,
    zm: `${name}: se le fue el virus zombie, y también está dejando de ser un mutante`, ya: `${name}: ya está volviendo a ser como antes`, t: `${name}: el Antídoto le sacó el veneno del Mutágeno`, peste: `${name}: se le fue la peste, y no se la agarra más`, gripe: `${name}: se le fue la gripe`, marca: `${name}: ya se curó. La marca del Mutágeno le queda para siempre`, nada: `${name}: no es un mutante ni un zombie, ni tiene nada que el Antídoto cure` }[r], 3500); showPanel();
}
function antidote(o) {
  const i = cureIll(world, grid, o, clock.tick), t = cureTox(world, grid, o), z = cureZ(world, grid, village, o, clock.tick), m = revert(world, grid, o, clock.tick), did = i || t || z || m === 'vuelve', p = o.e != null ? world.get(o.e, 'Position') : o.c ?? o.b; resettle();
  if (did) omenOn(o, 'cure');
  if (did) for (let n = 0; n < 7; n++) burst(p.x + (n % 3 - 1) * 0.3, p.y - (p.z ?? 0) - 0.1 - n * 0.1, 'antidote');
  return z ? (m === 'vuelve' ? 'zm' : 'z') : m === 'vuelve' ? 'm' : t ? 't' : i ? i : m === 'nada' && stained(world, o) ? 'marca' : m;
}
// La peste: hay que tocar a alguien. De ahí en más se contagia sola.
function infectAt(sx, sy, touch) {
  const o = touched(sx, sy, touch);
  if (!o) { toast('Tocá a una persona o a un animal para enfermarlo'); return; }
  slices.finish(); const name = touchedName(o), f = grid.arena && fighterAt(o);
  const r = f ? arenaGod.giveIll(world, grid, f, clock.tick) : sicken(world, grid, o, clock.tick); if (r === 'ok') omenOn(o, 'plague');
  toast({ ok: `${name}: tiene la peste, y se la va a pasar a los que tenga cerca`, ya: `${name}: ya tiene la peste`, inmune: `${name}: ya se salvó de la peste y no se la agarra más`, nada: 'A los insectos y a los corales la peste no les hace nada' }[r], 3500);
}
stage.addEventListener('pointermove', e => {
  if (dragging && e.pointerType === 'mouse' && !e.buttons) dropDrag();      // ya no hay ningún botón apretado y nadie avisó que se soltó: si no, el mapa se iba pegado al mouse
  if (e.target !== cv && e.target.closest?.('.glass, .toolbar, .side')) return;   // sobre los paneles y el dock no se lee el mapa (el cartel muestra la ficha)
  if (touchPts.has(e.pointerId)) {
    touchPts.set(e.pointerId, [e.offsetX, e.offsetY]);
    if (pinch && touchPts.size === 2) {
      const p = pinchOf();
      cam.pan(p.c[0] - pinch.c[0], p.c[1] - pinch.c[1]); cam.zoomAt(p.d / pinch.d, ...p.c);
      pinch = p; return;
    }
  }
  if (!pinch && !ghostBy && !(dragging && panOnly) && (dragging || e.pointerType === 'mouse') && (e.target === cv || e.target === stage)) aimAt(e);
  if (e.pointerType === 'mouse' || dragging) hoverSoon(e.offsetX, e.offsetY, e.pointerType !== 'mouse');
  if (!dragging) return;
  moved += Math.abs(e.offsetX - lastPt[0]) + Math.abs(e.offsetY - lastPt[1]);
  if (held) { held.x = e.offsetX; held.y = e.offsetY; }
  else if (chase.who != null && moved < 8) { /* un toque que tembló: lo sigue igual */ }
  else if (grab) { if (moved > 4) { const [x, y] = worldAt(e.offsetX, e.offsetY), nx = x + grab[0], ny = y + grab[1]; if (Math.floor(nx) !== Math.floor(ghost.x) || Math.floor(ny) !== Math.floor(ghost.y)) moveGhost(nx, ny); } }
  else if (ghostBy && moved < 8) { /* un toque que tembló */ }
  else if (panOnly || ghostBy || tool.id === 'move' || isDrop(tool)) unfollow(), cam.pan(e.offsetX - lastPt[0], e.offsetY - lastPt[1]);
  else if (waiting) { if (moved > 8) { startStroke(); strokeAt(e.offsetX, e.offsetY, false); } }
  else strokeAt(e.offsetX, e.offsetY, false);
  lastPt = [e.offsetX, e.offsetY];
});
// Texto de la casilla bajo el puntero (bioma, altura, lago, volcán, granja, obra...).
let infoAt = null;
let hoverDue = 0;
function hoverSoon(...at) { infoAt = at; hoverDue ||= setTimeout(() => { hoverDue = 0; if (grid) showInfo(...infoAt); }, 120); }   // el mouse avisa cien veces por segundo: alcanza con mirar ocho
const hoverAgain = () => infoAt && showInfo(...infoAt);                // (el terreno cambió debajo del puntero)
function showInfo(sx, sy, touch = false) {
  infoAt = [sx, sy, touch];
  const [tx, ty] = tileAt(sx, sy);
  if (tx >= 0 && ty >= 0 && tx < map.W && ty < map.H) {
    const i = ty * map.W + tx, h = Math.round((map.elev[i] - params.sea) / (1 - params.sea) * 3200);
    const grass = map.bio[i] === B.waste ? `${map.rad[i] === RAD_PAINTED ? ' · envenenada: no sana sola' : ` · envenenada: ${map.rad[i]} ${map.rad[i] === 1 ? 'día' : 'días'} para sanar`}${WILD_NAME[map.wild?.[i]] ? ` · ${WILD_NAME[map.wild[i]]}` : ''}` : map.bio[i] === B.desert ? ' · casi sin pasto' : grid.grassMax(i) > 0 ? ` · pasto ${Math.round(grid.grass[i] / grid.grassMax(i) * 100)}%` : '';
    const f = grid.farm[i], farm = f ? ` · ${FARM_TEXT[f]}${f === FARM.SOWN ? ' ' + Math.round(grid.growth[i] * 100) + '%' : ''}` : '';
    const pn = grid.pen?.[i] ?? -1, pen = pn >= 0 ? ` · corral (${grid.pens[pn].cows} de ${grid.pens[pn].cap} animales)` : '';
    const pl = grid.plan[i], k = KINDS[pl || grid.built[i]];
    const build = pl ? ` · plano de ${k.name.toLowerCase()} (${ITEM_NAMES[k.item]} ${grid.planHave[i]}/${k.need}) · lo hace la gente de ${factionOf(villageById(village, grid.planOwner[i])).name}` : k ? ` · ${k.name.toLowerCase()}` : '';
    const ore = grid.ore?.[i] ? ` · ${ORE_NAME[grid.ore[i]].toLowerCase()} (quedan ${oreHas(i)} de ${ITEM_NAMES[ORE_ITEM[grid.ore[i]]]})` : '';
    const ck = caveAt(grid, tx, ty), bats = ck < 0 ? 0 : caveBats(grid, ck), od = bearDenAt(grid, tx + 0.5, ty + 0.35, 0.9);
    const cave = (ck < 0 ? '' : ` · <b>${grid.caves[ck].name}</b> (${[caveBears(world, grid, ck, clock.tick).act.toLowerCase(), bats ? `${bats} ${bats === 1 ? 'murciélago' : 'murciélagos'}` : ''].filter(Boolean).join(' · ') || 'vacía'})`) + (od ? ` · <b>Osera ${od.name}</b> (${bearDenAct(world, grid, od).toLowerCase()})` : '');
    const hv = hiveAt(grid, tx, ty), ah = anthillAt(grid, tx, ty), bees = (hv ? ` · ${hiveText(hv)}` : '') + (ah ? ` · ${isTermite(grid, ah) ? `torre de tierra donde viven ${Math.round(ah.ants)} termitas` : anthillText(ah)}` : '') + flowerText(grid, i) + (grid.herb?.[i] ? ` · ${plantOf(grid, i)?.name.toLowerCase() ?? ''}` : '');
    const t = dragging && moved > 12 ? null : pickAt(sx, sy, touch), fighter = grid.arena && t?.o && fighterOf(grid, null, t.o), bug = fighter ? `<strong>${unitName(fighter.unit)}</strong>${fighter.side === arenaGod.ZOMBIES ? 'Es un zombie' : `Pelea por el bando ${SIDES[fighter.side].name.toLowerCase()}`}` : t?.k === 'critter' ? critterInfo(grid, t.o) : t?.k === 'bug' ? bugInfo(grid, t.o) : null;     // la criatura que se ve ahí
    if (bug) { $('info').innerHTML = bug; flashInfo(); return; }
    const vn = nearestVolcano(grid, tx, ty, CONE_R), VST = { dormant: 'dormido', rumbling: 'retumba', erupting: '¡en erupción!' };
    const volcText = (vn ? ` · ${vn.name} (${VST[vn.state]})` : '') + (lavaAt(grid, i) ? ' · <b style="color:#ff8c1a">lava ardiente</b>' : grid.basalt?.[i] ? ' · roca volcánica' : '')
      + (grid.ash?.[i] ? ` · ceniza ${grid.ash[i]}%` : grid.fertile?.[i] ? ' · tierra fértil' : '');
    const lk = lakeAt(grid, i);
    if (lk) {                                                       // lagos: nombre, tipo de agua y nivel
      const st = lakeState(lk), dry = !grid.lakeWet[i];
      const ft = lk.sea || lk.fish > 0 || grid.critterState?.roe?.[lk.id] ? fishTally(grid, lk) : null;   // cuántos peces: grandes, alevines y huevos
      const ib = lk.sea && bergAt(grid, ...worldAt(sx, sy)), I = ib && bergInfo(grid, ib);
      $('info').innerHTML = ib ? `<strong>${I.flat ? 'Placa de hielo' : 'Iceberg'}</strong>${I.up ? `Arriba hay ${I.up}` : I.flat ? 'Flotando en el mar helado' : I.stuck ? 'Encallado: tocó fondo' : 'Flotando a la deriva'}${I.split ? ' · Rajado por una explosión' : ''}${I.flat ? '' : ` · Le queda el ${I.left}% del hielo`}` : lk.sea ? `<strong>${frozenTile(map, i) ? 'Mar helado' : 'Mar'}</strong>Agua salada · No potable · Peces de la costa: ${tallyText(ft)}` :
        `<strong>${lk.name}</strong>${st === 'seco' ? 'Seco · lecho de barro' : `Agua dulce · Nivel ${Math.round(lk.level)}% · Potable · ${ft && (ft.big || ft.kid || ft.egg) ? `Peces: ${tallyText(ft)}` : 'sin peces'}`}${dry && st !== 'seco' ? ' · orilla seca' : ''}${grid.weather === 'rain' && st !== 'seco' ? ' · subiendo con la lluvia' : ''}${lk.spring ? (lk.level < 30 ? ' · lo alimentan vertientes: no se seca del todo' : '') : ' · sin vertiente: vive de la lluvia, en una seca se seca'}`;
    } else
    $('info').innerHTML = `<strong>${ah && isTermite(grid, ah) ? ah.name : map.oasis?.[i] ? 'Oasis' : isleTile(map, i) ? 'Isla de hielo' : BIOMES[map.bio[i]].name}</strong>${h >= 0 ? 'Altura ' + h + ' m' : 'Profundidad ' + -h + ' m'}${grass}${ore}${cave}${bees}${volcText}${farm}${build}${pen}`;
    flashInfo();
  }
}
function endTouch(e) {
  if (!touchPts.delete(e.pointerId)) return false;
  if (pinch) { if (touchPts.size < 2) pinch = null; return true; }   // fin de un pellizco: no selecciona
  return false;
}
stage.addEventListener('pointerup', e => { try { letUp(e); } finally { dragging = false; } });   // pase lo que pase al tocar, el mapa queda suelto
function letUp(e) {
  const wasPinch = endTouch(e), carried = release();
  if (!wasPinch && !carried && dragging && !panOnly && moved < (e.pointerType === 'mouse' ? 5 : 12)) {   // clic sin arrastrar = seleccionar o soltar
    const x = e.offsetX, y = e.offsetY, touch = e.pointerType !== 'mouse';
    if (ghostBy) { if (!grab) moveGhost(...worldAt(x, y)); }         // tocar otro lugar: la marca va para ahí
    else if (tool.id === 'move') selectAt(x, y, touch);
    else if (tool.god) useGod(x, y, touch);
    else if (isDrop(tool)) { const ids = world.nextId; if (tool.spawn) spawnAt(x, y); else bugTool(x, y, true); if (world.nextId > ids && !NOT_FREED.has(tool.id)) { feats.freed(tool.id); lookFeats(); } }
  }
  if (!wasPinch) startStroke();                                     // un toque corto también pinta
  // Puede faltar el último pointermove, sobre todo al levantar el dedo tras un trazo corto.
  if (!wasPinch && dragging && !panOnly && (lineTool(tool) || tool.erase)) {
    if (lastPt && (e.offsetX !== lastPt[0] || e.offsetY !== lastPt[1])) buildAt(e.offsetX, e.offsetY);
    if (missed) toast(`${tool.label} · ${missed}`, 2600);
  }
  if (brushPoint && !wasPinch && dragging && !panOnly) {
    aimAt(e);
    if (e.pointerType !== 'mouse') aimTimer = setTimeout(clearAim, 600);
  }
}
function dropDrag() { dragging = false; clearAim(); release(); dropWaiting(); }
stage.addEventListener('pointercancel', e => { endTouch(e); dropDrag(); });
stage.addEventListener('wheel', e => { if (e.target.closest('.summary, .toolbar, .side, .panel')) return; e.preventDefault(); cam.zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.offsetX, e.offsetY); }, { passive: false });
const landTiles = () => { let n = 0; for (const b of map.bio) if (b >= FIRST_LAND) n++; return n; };
// Para el logro de pintar cada tierra: cuenta las casillas de ese bioma, solo mientras falte.
const newLand = k => (feats.LANDS.includes(k) && !feats.state.did['pinta_' + k] ? () => map.bio.reduce((n, b) => n + (b === B[k]), 0) : null);
const painted = k => { feats.did('pinta_' + k); lookFeats(); };
let lastPaint = null;                                                  // la última casilla que tocó el pincel, hasta que el terreno se rehace
function paintAt(sx, sy) {
  const [tx, ty] = tileAt(sx, sy), i = ty * map.W + tx, pond = grid.lakes?.[grid.lakeId?.[i]];
  lastPaint = i;
  if (tool.brush !== 'iceisle' || !pond || pond.sea) brush(map, tx, ty, brushSize, tool.brush, params.sea);
  terrainDirty = true; sound.brush(tool.brush);
  if (tool.brush === 'iceisle' && !isleTile(map, i) && performance.now() > dryAt && !pond?.sea) {
    dryAt = performance.now() + 3000;
    toast(pond ? 'Ese es un lago de agua dulce: la isla de hielo va en el mar' : 'La isla de hielo va en el mar: tocá el agua salada');
  }
}
// Quitar y poner árboles, piedras y minerales (world/nature-tools.js), plantas chicas y nidos (world/nature-small.js). Un toque pone uno, o en la casilla libre de al lado; arrastrando van quedando separados.
let naturePut = null, natureDirty = false;                             // la última casilla donde se puso algo en este trazo; hay que revisar lo encimado antes de dibujar
function natureTool(sx, sy, first) {
  if (tool.nature === 'home' && !first) return;                          // de a una por toque
  const [wx, wy] = worldAt(sx, sy), cut = tool.nature === 'cut', small = cut && tool.what !== 'tree' && typeof tool.what === 'string', one = cut && !small && first && brushSize === 1;   // small: plantas chicas y nidos (world/nature-small.js)
  const [tx, ty] = one ? natureAt(grid, wx, wy, tool.what) : tileAt(sx, sy), [fx, fy] = lastTile ?? [tx, ty], n = Math.max(Math.abs(tx - fx), Math.abs(ty - fy));
  if (first) naturePut = null; lastTile = [tx, ty];
  let did = 0;
  for (let s = first ? 0 : 1; s <= Math.max(n, first ? 0 : 1); s++) {
    const x = Math.round(fx + (tx - fx) * (n ? s / n : 0)), y = Math.round(fy + (ty - fy) * (n ? s / n : 0)); if (!grid.inside(x, y)) continue;
    if (small) { const o = clearSmall(world, grid, x === tx && y === ty ? wx : x + 0.5, x === tx && y === ty ? wy : y + 0.5, brushSize, tool.what, clock.tick); did += o.n; if (o.say) toast(o.say, 4500); continue; }
    if (cut) { did += clearNature(grid, x, y, brushSize, tool.what, clock.tick); continue; }
    if (tool.nature === 'plant' || tool.nature === 'flower' || tool.nature === 'sea' || tool.nature === 'home') {
      if (!first && naturePut && Math.hypot(x - naturePut[0], y - naturePut[1]) < (tool.put === 'mint' || tool.put === 'chamomile' || tool.put === 'weed' || (tool.nature === 'flower' && tool.put !== 'sunflower') ? 1 : 2)) continue;
      const i = putSmall(world, grid, x, y, tool.put, clock.tick, !first);
      if (i >= 0) { did++; naturePut = [i % grid.w, (i / grid.w) | 0]; if (tool.nature === 'home' && Math.hypot(naturePut[0] - x, naturePut[1] - y) > 2.5) toast(tool.put === 'burrow' || tool.put === 'den' ? 'Ahí no entraba: quedó en el claro más cercano' : 'Ahí no entraba: quedó en el lugar más cercano', 4000); else if (first && tool.nature === 'flower' && budding(grid, tool.put)) toast('Todavía están cerradas: cada flor se abre cuando llega su tiempo', 4000); } else if (first) toast(whyNotSmall(grid, y * grid.w + x, tool.put), 4500);
      continue;
    }
    if (!first && naturePut && Math.hypot(x - naturePut[0], y - naturePut[1]) < 2) continue;
    const i = (tool.nature === 'tree' ? putTree : putOre)(world, grid, x, y, tool.put, clock.tick, !first);
    if (i >= 0) { did++; naturePut = [i % grid.w, (i / grid.w) | 0]; if (first && tool.put === ORE.COAL && tool.nature === 'ore' && coalStranded(grid, i)) toast('Carbón lejos de la montaña: los aldeanos solo lo sacan por una mina, y la abren al pie de la roca', 4500); }
    else if (first) toast(grid.tree[y * grid.w + x] && tool.nature === 'tree' ? 'Ahí ya hay un árbol' : whyNot(grid, y * grid.w + x, tool.nature === 'tree'));
  }
  if (!did) return;
  sound.brush((cut ? ['tree', 'flower', 'herb', 'shroom', 'weed', 'coral', 'bush', 'lily', 'hive'].includes(tool.what) : tool.nature === 'tree' || tool.nature === 'sea' || tool.nature === 'plant' || tool.nature === 'flower') ? 'wet' : 'dry');
  natureDirty = true; hoverAgain?.(); showPanel();
}
// Marca casillas de granja con el tamaño del pincel; los aldeanos las aran, siembran y cosechan.
function zoneAt(sx, sy) {
  const [tx, ty] = tileAt(sx, sy), r = Math.max(0, brushSize - 1);
  const town = townToBuild(); if (!town) return;
  if (tool.zone === 'pile') {                                      // zona de acopio: casilla por casilla
    if (canPile(grid, tx, ty) && lineFits(grid, ty * grid.w + tx, 0)) { makePile(world, grid, town, tx, ty); refreshCovered(grid, drawings(grid, world)); if (town.piles.length === 1) toast('Zona de acopio: los aldeanos dejarán aquí lo que junten si les queda más cerca que el almacén'); }
    return;
  }
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r && zoneFarm(grid, tx + x, ty + y, town.id ?? 0)) { const i = (ty + y) * grid.w + tx + x; markHand(grid, i); if (instant()) plowNow(grid, i, clock.tick); }
}
// Para qué pueblo es lo que se construye: el que se eligió en el cajón de Construir; si no se eligió ninguno, el más cercano a lo que se está
// mirando. En Modo Dios (y en el mundo sin vida) la obra aparece terminada; en los demás queda marcada y la levanta la gente de ese pueblo.
const instant = () => params.start === 'god';
const FIRST_OF = { neander: 'tu primer neandertal', dwarf: 'tu primer enano', orc: 'tu primer orco', elf: 'tu primer elfo', alien: 'tu primer alien', ice: 'tu primer aldeano en la isla de hielo' };
const buildTowns = (folk = tool.folk) => (village ? allVillages(village).filter(v => v.center && (folk === 'ice' ? iceTown(grid, v) : (v.race ?? null) === (folk ?? null))) : []);   // lo de los enanos, para un pueblo de enanos
function townToBuild(again = false, folk = tool.folk) {               // again: volver a mirar cuál está más cerca
  const towns = buildTowns(folk), was = buildFor[folk ?? ''], has = was && towns.find(v => (v.id ?? 0) === was.id);
  if (has && (was.picked || !again)) return has;
  const [x, y] = worldAt(viewW / 2, viewH / 2), far = v => Math.hypot(v.center[0] - x, v.center[1] - y);
  const near = towns.reduce((a, v) => (!a || far(v) < far(a) ? v : a), null);
  buildFor[folk ?? ''] = near && { id: near.id ?? 0, picked: false };
  return near;
}
const FAR_WORK = 40;                                                   // casillas desde el centro del pueblo: más lejos les cuesta animarse (give-up.js)
// Una obra puesta en la casilla (x, y). Tocar una que ya está marcada, en Modo Dios, la termina.
function placeWork(x, y) {
  const i = y * grid.w + x, town = townToBuild(), marked = grid.inside(x, y) && instant() && grid.plan[i] === tool.build;
  if (!marked && (!grid.inside(x, y) || !lineFits(grid, i, tool.build) || !placePlan(grid, x, y, tool.build, town?.id ?? 0))) return null;
  const v = marked ? villageById(village, grid.planOwner[i]) : town;
  markHand(grid, i);
  if (instant()) buildNow(v ? scoped(world, v.id ?? 0) : world, grid, v, i, clock.tick);
  return v ?? true;
}
// Un puente: se toca el agua, y busca las dos orillas. race: el de esa raza (data/race-town.js), que lo hace con lo suyo.
function bridgeTap(bx, by, race) {
  const town = townToBuild(); if (!town && (race || !instant())) return;
  const old = bridgeAt(grid, bx, by), s = old ?? spanThrough(grid, bx, by);
  if (!s || (old && !(instant() && doneOf(grid, old) < old.n))) { if (!old) toast('El puente va sobre agua angosta: tocá el agua entre dos orillas libres, a 8 casillas como mucho'); return; }
  const b = old ?? layBridge(grid, s, town?.id ?? 0, clock.tick); if (race && !old) b.race = race;
  if (instant()) { for (const [x, y] of spansOf(b)) { const i = y * grid.w + x; if (grid.built[i] === BUILD.BRIDGE) continue; if (!grid.plan[i]) placePlan(grid, x, y, BUILD.BRIDGE, b.v); buildNow(town ? scoped(world, town.id ?? 0) : world, grid, town, i, clock.tick); } b.done = clock.tick; showPanel(); }
  else toast(`${race ? BRIDGE[race].name : 'Puente'}: la obra queda en manos de ${factionOf(town).name}`, 3000);
}
// Lo de cada raza (world/race-works.js): una por toque, para un pueblo suyo.
function raceWorkAt(sx, sy) {
  const [x, y] = tileAt(sx, sy), work = tool.work, town = townToBuild(); if (!town || !grid.inside(x, y)) return;
  if (work.of === 'bridge') { bridgeTap(x, y, work.race); return; }
  const sw = scoped(world, town.id ?? 0), name = factionOf(town).name, on = instant() ? sameSite(sw, grid, town, work, x, y) : null;   // tocar la que están levantando la termina
  if (on == null && growRace(sw, grid, town, work, instant())) { toast(instant() ? `${work.label}: la hicieron sobre la que ya tenían en ${name}` : `${work.label}: la van a hacer sobre la que ya tienen en ${name}`, 3500); showPanel(); return; }
  if (on == null && hasOne(world, town, work)) { toast(`${work.label}: en ${name} ya hay, y alcanza para todo el pueblo`, 3500); return; }
  if (on == null && !raceFits(world, grid, work, x, y)) { toast('No entra ahí: hace falta un claro sin agua, roca, casas, cercas ni cultivos'); return; }
  if (instant()) { raiseRace(sw, grid, town, work, x, y, clock.tick, on); clearRoofs(grid, world); territorySystem(grid, village, clock.tick, true); showPanel(); return; }
  askRace(sw, grid, town, work, x, y);
  toast(`${work.label}: la obra queda en manos de ${name}${Math.hypot(town.center[0] - x, town.center[1] - y) > FAR_WORK ? '. Les queda lejos: puede que nadie quiera ir' : ''}`, 3000);
}
// Lo de la isla de hielo (world/ice-works.js): iglú, bote de cuero y lámpara, para un pueblo que vive ahí. Lo que ya se ve hecho (la lámpara) es del pueblo de ese iglú.
const ICE_NO = { office: 'El iglú va sobre la isla de hielo', room: 'No entra ahí: hace falta un claro en el hielo, lejos del borde, de otras casas y de los nidos', shore: 'El bote va en el borde de la isla de hielo, con mar abierto al lado', igloo: 'La lámpara va adentro de un iglú terminado: tocá uno' };
function iceWorkAt(sx, sy) {
  const [x, y] = tileAt(sx, sy); let town = townToBuild(); if (!town || !grid.inside(x, y)) return;
  const on = tool.ice === 'fatLamp' && drawnAt(grid, y * grid.w + x); if (on?.igloo) town = villageById(village, on.village ?? 0) ?? town;
  const r = { igloo: putIgloo, skinBoat: putBoat, fatLamp: putLamp }[tool.ice](scoped(world, town.id ?? 0), grid, town, x, y, clock.tick, instant()), name = factionOf(town).name;
  if (r === 'done') { clearRoofs(grid, world); territorySystem(grid, village, clock.tick, true); showPanel(); return; }
  toast(ICE_NO[r] ?? (r === 'has' ? (tool.ice === 'fatLamp' ? 'Ese iglú ya tiene su lámpara' : `En ${name} ya tienen un bote, y alcanza para todo el pueblo`) : r === 'doing' ? `En ${name} ya están armando uno`
    : tool.ice === 'skinBoat' ? `Bote de cuero: lo va a armar la gente de ${name} cuando junte palos y cueros de foca` : tool.ice === 'fatLamp' ? `Lámpara de grasa: la va a hacer la gente de ${name} cuando tenga piedra o huesos` : `Iglú: la obra queda en manos de ${name}`), 3500);
}
const lineTool = t => t.build && !bigKind(t.build) && t.build !== BUILD.BRIDGE;
const hasPreview = t => sized(t) || lineTool(t) || placed(t) || t.zone === 'pile';
const STOP = {
  water: 'Hay agua', terrain: 'Terreno intransitable', bridge: 'Hay un puente', cave: 'Entrada de una cueva u osera',
  rock: 'Roca de montaña', farm: 'Hay un campo', building: 'Lugar ocupado', ore: 'Hay una piedra o mineral',
  planned: 'Ya hay un plano',
};
// Si lo que estorba es un edificio, el cartel dice cuál.
const stopText = (x, y, why) => (why === 'building' && drawnAt(grid, y * grid.w + x)?.name) || STOP[why] || '';
function lineStop(x, y) {
  if (!grid.inside(x, y)) return 'outside';
  const i = y * grid.w + x;
  if (tool.zone === 'pile') {
    if (canPile(grid, x, y) && lineFits(grid, i, 0)) return null;
    return !grid.terrainPassable(x, y) && grid.map.bio[i] < B.beach ? 'water' : grid.ore?.[i] ? 'ore' : grid.farm[i] ? 'farm' : 'building';
  }
  if (instant() && grid.plan[i] === tool.build) return null;
  if (!lineFits(grid, i, tool.build)) return grid.ore?.[i] ? 'ore' : 'building';
  return planObstacle(grid, x, y, tool.build);
}
const eraseRadius = () => Math.max(0, brushSize - 2);
function eraseBuilding(x, y) {
  if (!instant() || !grid.inside(x, y)) return null;
  const i = y * grid.w + x;
  return grid.farm[i] || grid.plan[i] || grid.road[i] === 3 || (grid.built[i] && grid.built[i] !== BUILD.PLAZA) ? null : buildingAt(world, grid, x, y);
}
// Lo que ocuparía la construcción elegida. Con el mundo andando se vuelve a mirar unas pocas veces por segundo, no en cada cuadro.
let footAt = { key: '' }, putAt = null;                             // putAt: la que se acaba de poner, mientras no se mueva de ahí
function footHere(x, y) {
  const town = townToBuild(), now = performance.now(), key = `${tool.id}|${x}|${y}|${town?.id ?? 0}|${grid.buildVersion}|${grid.planList.length}`;
  if (footAt.key !== key || footAt.grid !== grid || now - footAt.t > 400) footAt = { key, grid, t: now, f: town ? footprint(scoped(world, town.id ?? 0), grid, tool, town, x, y, instant()) : null };
  return footAt.f;
}
function previewBrush(ctx, vw, vh) {
  const [sx, sy] = ghost ? ghostAt() : brushPoint, [wx, wy] = worldAt(sx, sy), tx = Math.floor(wx), ty = Math.floor(wy);
  if (!grid.inside(tx, ty)) return;
  const n = brushSize, red = '#ff7777', gold = '#fbe3ac';
  const area = { x: tx, y: ty, w: 1, h: 1, text: '1 × 1', color: gold };
  if (placed(tool)) {
    if (putAt && putAt.at !== `${tool.id}|${tx}|${ty}`) putAt = null;
    const f = putAt?.f ?? footHere(tx, ty); if (!f) return;
    if (ghost) { ghost.f = f; syncGhost(); }
    const why = putAt ? '' : f.note ?? (f.ok ? '' : f.stop ? stopText(f.stop.x, f.stop.y, f.stop.why) : 'No entra ahí');
    Object.assign(area, { x: f.x, y: f.y, w: f.w, h: f.h, grid: true, color: putAt ? gold : f.ok ? '#5fd38d' : red, text: [f.size, why].filter(Boolean).join(' · ') });
  } else if (lineTool(tool) || tool.zone === 'pile') {
    const reason = lineStop(tx, ty);
    const same = reason === 'placed' || reason === 'planned';
    area.color = same ? gold : reason ? red : '#5fd38d';
    area.text = same && dragging ? '' : stopText(tx, ty, reason);
  } else if (tool.erase) {
    const d = (!dragging || waiting) && eraseBuilding(tx, ty), r = eraseRadius(), width = 2 * r + 1;
    area.color = red;
    if (d) {
      const [l, right, up, down] = d.box ?? [0, 0, 0, 0];
      Object.assign(area, { x: d.x + l, y: d.y + up, w: right - l + 1, h: down - up + 1, text: d.st.name || 'Edificio' });
    } else Object.assign(area, { x: tx - r, y: ty - r, w: width, h: width, grid: true, text: width + ' × ' + width });
  } else if (tool.brush) {
    // Solo los tamaños mayores pintan con radio. El primero es la casilla señalada.
    if (n > 1) Object.assign(area, { x: tx + 0.5 - n, y: ty + 0.5 - n, w: 2 * n, h: 2 * n, radius: n, text: 'Radio ' + n });
  } else {
    const cut = tool.nature === 'cut', small = cut && tool.what !== 'tree' && typeof tool.what === 'string';
    if (cut) area.color = red;
    const plant = small && smallTile(grid, tx, ty, tool.what);
    if (n === 1) {
      if (plant) [area.x, area.y] = plant;
      else if (cut && !small && (!dragging || waiting)) [area.x, area.y] = natureAt(grid, wx, wy, tool.what);
    } else if (small && !plant) {
      const radius = smallRadius(n);
      Object.assign(area, { x: wx - radius, y: wy - radius, w: 2 * radius, h: 2 * radius, radius, text: 'Ø ' + (2 * radius).toFixed(1).replace('.', ',') });
    } else {
      const r = n - 1, width = 2 * r + 1;
      // Granja y los cortes por casilla alcanzan hasta n − 0,5.
      Object.assign(area, { x: tx - r, y: ty - r, w: width, h: width, size: n, diskLimit: n * r, text: 'Ø ' + width });
    }
  }
  drawBrush(ctx, cam, TILE * cam.z, grid, vw, vh - (parseFloat(document.body.style.getPropertyValue('--barh')) || 0), sx, sy, area, !!ghost || (dragging && byTouch));
}
// Cercas, muros y puertas se trazan en línea casilla por casilla (sin saltos al arrastrar rápido).
function buildAt(sx, sy) {
  if (bigKind(tool.build)) {                                        // choza o cuartel: uno por clic, en un lugar con espacio
    const [hx, hy] = tileAt(sx, sy);
    const dock = tool.build === 8, plaza = tool.build === BUILD.PLAZA;
    if (lastTile || !townToBuild()) return;
    lastTile = [hx, hy];
    if (tool.build === BUILD.CASTLE && castleOf(world, townToBuild()) != null) { toast(`${factionOf(townToBuild()).name} ya tiene su castillo`); return; }
    const k = instant() && markedNear(grid, tool.build, hx, hy);   // una que ya marcó la gente, justo ahí
    const at = k ? [k % grid.w, (k / grid.w) | 0] : [hx, hy], fits = k || workFits(world, grid, hx, hy, tool.build);
    const v = fits && placeWork(...at);
    if (!v) { toast(tool.build === BUILD.CASTLE ? 'El castillo no entra ahí: es más ancho que una casa y no va pegado al agua' : dock ? 'El muelle va en la orilla: tierra libre junto a aguas bajas' : plaza ? 'La plaza no entra ahí: hace falta un claro de 5x5 sin agua, roca, casas, cercas ni cultivos' : 'No entra ahí: hace falta un claro sin agua, roca, casas, cercas ni cultivos'); return; }
    if (instant()) { clearRoofs(grid, world); territorySystem(grid, village, clock.tick, true); showPanel(); }
    else toast(`${KINDS[tool.build].name}: la obra queda en manos de ${factionOf(v).name}${Math.hypot(v.center[0] - hx, v.center[1] - hy) > FAR_WORK ? '. Les queda lejos: puede que nadie quiera ir' : ''}`, 3000);
    return;
  }
  if (tool.build === BUILD.BRIDGE) { if (!lastTile) bridgeTap(...(lastTile = tileAt(sx, sy)), null); return; }   // uno por toque
  const [tx, ty] = tileAt(sx, sy), [fx, fy] = lastTile ?? [tx, ty];
  if (tool.erase && !lastTile) {   // Solo al apoyar. Al arrastrar se borran cercas sin llevarse la casa de al lado.
    const d = eraseBuilding(tx, ty);
    if (d) { const no = takeDown(world, grid, village, d, clock.tick); if (no) toast(no, 3500); else { territorySystem(grid, village, clock.tick, true); noOverlap(grid, world, clock.tick); showPanel(); } lastTile = [tx, ty]; return; }
  }
  const n = Math.max(Math.abs(tx - fx), Math.abs(ty - fy));
  let px = fx, py = fy, changed = false;
  const towns = tool.erase ? allVillages(village) : null;
  for (let s = lastTile ? 1 : 0; s <= n; s++) {
    const x = Math.round(fx + (tx - fx) * (n ? s / n : 0)), y = Math.round(fy + (ty - fy) * (n ? s / n : 0));
    if (x !== px && y !== py) {
      // Una diagonal se cierra por un costado. Si lo tapa el agua u otra obra, probar por el libre.
      const stop = !tool.erase && lineStop(x, py);
      const other = y * grid.w + px;
      if (stop && stop !== 'placed' && stop !== 'planned' && !grid.built[other] && !grid.plan[other] && !lineStop(px, y)) apply(px, y);
      else apply(x, py);
    }
    apply(x, y); px = x; py = y;
  }
  lastTile = [tx, ty];
  // Si está en pausa, no habrá un paso de la simulación para liberar el lugar del acopio o las ruinas.
  if (changed) refreshCovered(grid, drawings(grid, world));
  function apply(x, y) {
    if (!tool.erase) {
      if (!placeWork(x, y) && !missed) {
        const why = lineStop(x, y);
        if (why !== 'placed' && why !== 'planned') missed = stopText(x, y, why);
      }
      return;
    }
    const r = eraseRadius();
    for (let ty = Math.max(0, y - r); ty <= Math.min(grid.h - 1, y + r); ty++) {
      for (let tx = Math.max(0, x - r); tx <= Math.min(grid.w - 1, x + r); tx++) {
        demolish(grid, tx, ty);
        if (clearRuinAt(world, grid, tx, ty)) changed = true;
        for (const v of towns) if (removePileAt(world, grid, v, tx, ty)) changed = true;
      }
    }
  }
}
// Terreno → Flores, Panal, Hormiguero y Termitero. Vida → Mariposas, Saltamontes, Patos, Ranas, Búho, Águila, Golondrinas y Tiburón.
function bugTool(sx, sy, first) {
  const [tx, ty] = tileAt(sx, sy);
  if (!grid.inside(tx, ty)) return;
  if (tool.bug === 'flowers') {
    const n = plantFlowers(grid, tx, ty, 2);
    if (first && !n && !grid.flower[ty * grid.w + tx]) toast('Ahí no crecen flores: van en praderas, sabanas, colinas y claros del bosque, lejos de caminos, campos y casas');
    return;
  }
  if (!first) return;
  if (tool.bug === 'anthill') {
    const a = placeAnthill(grid, tx, ty);
    toast(a ? Math.hypot(a.x - tx, a.y - ty) > 6 ? `Ahí no se puede cavar: la reina voló hasta la tierra buena más cercana y fundó el ${a.name}` : `Nuevo hormiguero: el ${a.name}. Sus hormigas hacen filas hasta la comida que encuentran` : 'En este mapa no queda tierra con pasto libre para un hormiguero');
    return;
  }
  if (tool.bug === 'mound') {
    const a = placeMound(grid, tx, ty);
    toast(a ? Math.hypot(a.x - tx, a.y - ty) > 6 ? `Ahí no se puede cavar: el ${a.name} quedó en la tierra buena más cercana` : `Nuevo termitero: el ${a.name}. Adentro hay una reina, un rey, obreras y soldados` : 'En este mapa no queda tierra libre para un termitero');
    return;
  }
  if (tool.bug === 'ant' || tool.bug === 'bee') { toast(releaseSwarm(grid, tool.bug, tx, ty, clock.tick)); return; }
  if (tool.bug === 'termite') { releaseTermites(grid, tx, ty, clock.tick); toast('Una pareja de termitas sin alas: se buscan por el olor y, si nadie se las come, cavan juntas un termitero'); return; }
  if (tool.bug === 'fish') { toast(releaseFish(grid, tx, ty)); return; }
  if (tool.bug === 'piranha') { toast(releasePiranhas(grid, tx, ty)); return; }
  if (tool.bug === 'duck' || tool.bug === 'frog') { toast(releaseCritters(grid, tool.bug, tx, ty)); return; }
  const burns = { shark: '¡Un tiburón en la lava!', whale: '¡Una ballena en la lava!', orca: '¡Una orca en la lava!', krill: '¡Krill en la lava!' }[tool.bug];   // no caminan: no tienen cómo salir
  if (burns && landedOn(grid, tx, ty) === 'lava') { releaseHunter(grid, tool.bug, tx, ty, Math.random, world); toast(`${burns} No tiene cómo salir`); return; }
  if (['owl', 'eagle', 'vulture', 'heron', 'swallow', 'shark', 'anteater', 'tortoise', 'turtle', 'crab', 'scorpion', 'mole', 'fairy', 'squirrel', 'hedgehog', 'chameleon', 'lizard', 'monkey', 'parrot', 'toucan', 'sloth', 'seal', 'leopard', 'seaotter', 'octopus', 'axolotl', 'urchin', 'clam', 'coral', 'penguin', 'polar', 'dragon', 'jaguar', 'caiman', 'whale', 'orca', 'krill'].includes(tool.bug)) { toast(releaseHunter(grid, tool.bug, tx, ty, Math.random, world)); return; }
  if (tool.bug === 'hive') {
    const h = placeHive(grid, tx, ty);
    toast(h?.flew ? `El enjambre vuela hasta el árbol de hoja más cercano y arma ahí el ${h.name}` : h ? `Nuevo panal: el ${h.name}. De día sus abejas salen a buscar flores` : 'Los panales cuelgan de árboles de hoja (robles, abedules, acacias): en este mapa no queda ninguno libre');
    return;
  }
  if (tool.bug === 'bat') { toast(releaseBats(grid, tx, ty)); return; }
  const NAMES = { butterfly: 'mariposas', hopper: 'saltamontes', cricket: 'grillos', caterpillar: 'orugas', fly: 'moscas', mosquito: 'mosquitos', wriggler: 'larvas de mosquito', maggot: 'larvas de mosca', beetle: 'escarabajos' };
  if (tool.bug === 'cricket' || tool.bug === 'caterpillar' || tool.bug === 'fly' || tool.bug === 'maggot' || tool.bug === 'mosquito' || tool.bug === 'wriggler' || tool.bug === 'beetle' || tool.bug === 'spider' || tool.bug === 'dragonfly' || tool.bug === 'nymph' || tool.bug === 'isoca' || tool.bug === 'worm' || tool.bug === 'torito') toast(releaseSmall(grid, tool.bug, tx, ty, clock.tick));
  else releaseBugs(grid, tool.bug, tx, ty, clock.tick);
}
function spawnAt(sx, sy) {
  const [tx, ty] = tileAt(sx, sy);
  if (!grid.inside(tx, ty)) return;
  if (tool.spawn === 'human') { const e = summonVillager(tx, ty, tool.race); if (e != null) selected = e; return; }
  selected = spawnAnimal(world, rng, tool.spawn, tx, ty, { ageFrac: 0.3 });
  dropped(selected, tx, ty, displayName(world, selected));
  if (SPECIES[tool.spawn].tameable && penOf(grid, world.get(selected, 'Position')) >= 0) world.add(selected, 'Livestock', { milk: 0, led: false, penned: true });
}
// Cae justo donde se tocó, sea lo que sea: del agua sale nadando y de la lava, la cumbre o un muro, por donde pueda (world/anywhere.js).
function dropped(e, tx, ty, who) {
  const on = landedOn(grid, tx, ty); if (!on) return;
  world.get(e, 'Mover')[on === 'water' ? 'swim' : 'out'] = 1;
  fellOn(on, who);
}
function fellOn(on, who) {
  if (on) toast({ lava: `¡${who} en la lava! Corre a salir, si llega`, water: `${who} en el agua: nada hacia la orilla. Si está muy lejos, se ahoga`, out: `${who}: busca por dónde bajar a tierra firme` }[on]);
}
// Invocar un aldeano: aparece con una nubecita de polvo (sin rayos de luz). El primero funda el lugar de reunión.
// Cada uno llega con 3 bayas en la mano, y el primero con la carga del pueblo (world/arrival-kit.js): el lugar donde aparece es solo un punto de reunión en el suelo.
// Con 8 de madera juntada, los aldeanos arman ahí el campamento con su fogata. Se alternan hombre y mujer.
// Aldeas que puso el jugador lejos de las que ya hay: cada una con su nombre y su propio reino: no conocen al rey de las otras.
const FAR_FROM_TOWN = 26;                                             // más lejos que esto de toda aldea: el aldeano funda otra
function townFor(tx, ty, race = null) {
  let best = null, bd = Infinity;
  for (const v of allVillages(village)) { if (!v.center || (v.race ?? null) !== race) continue; const [cx, cy] = v.called ?? v.center, d = Math.min(Math.hypot(v.center[0] - tx, v.center[1] - ty), v.moved ? 99 : Math.hypot(cx - tx, cy - ty)) - territoryRadius(v); if (d < bd) { bd = d; best = v; } }
  return bd <= FAR_FROM_TOWN - 10 ? best : null;
}
// Los que quedaron en la isla de hielo y ya no vuelven: se suman al pueblo que haya ahí, o empiezan uno (world/ice-folk.js).
function marooned(tick) {
  if (!village) return;
  for (const e of castaways(world, grid, allVillages(village), tick) ?? []) {
    const p = world.get(e, 'Position'), who = nameOf(world, e).split(' ')[0], old = villageById(village, world.get(e, 'Home').village ?? 0);
    const race = world.get(e, 'Person').race ?? null;                       // los de otra raza empiezan uno de los suyos: antes el neandertal quedaba en un pueblo de gente
    let town = allVillages(village).find(v => (race ? v.race === race && isleAt(grid, ...v.center) : iceTown(grid, v))); const born = !town;
    town ??= newTown(Math.floor(p.x), Math.floor(p.y), race); if (!town) return;
    moveTo(world, town, e); world.get(e, 'Brain').marooned = undefined; world.get(e, 'Brain').nextThink = 0;
    (old?.log ?? village.log).push({ day: clock.day, text: born ? `${who} quedó en la isla de hielo y no piensa volver a nado: empieza a vivir ahí` : `${who} se quedó a vivir con la gente del hielo` });
    countFolk();
    paintFactions(world, village);
  }
}
function newTown(tx, ty, race = null) {
  const called = [tx, ty];                                                // donde tocó quien juega: los que ponga ahí después son de este pueblo, aunque el centro haya quedado más lejos (townFor)
  const towns = allVillages(village), id = nextTownId(grid, village), kin = t => (t.race ?? null) === race;
  // Dos pueblos puestos en el mismo lugar: cada uno con su centro, y lejos como para que las casas de uno no queden entre las del otro. Si la isla no da, un poco más cerca.
  const apart = k => (x, y) => towns.every(t => !t.center || Math.hypot(t.center[0] - x, t.center[1] - y) >= (kin(t) ? 9 : Math.max(9, k * Math.max(18, territoryRadius(t) + 6))));
  let far = apart(1);
  if (!far(tx, ty)) for (const k of [1, 0.7, 0.5]) { far = apart(k); let tries = 12; const at = nearestLand(grid, tx, ty, (x, y) => grid.passable(x, y) && far(x, y) && tries > 0 && (tries--, !!findPath(grid, tx, ty, x, y, { maxNodes: 9000 })), 40); if (at) { [tx, ty] = at; break; } }
  const v = foundVillage(world, grid, rng, true, { at: [tx, ty], settlers: [], bare: true, id, free: far });
  if (!v) return null;
  v.called = called;
  if (race) v.race = race;
  v.faction = { name: (race ? null : reviveGhost(world, grid, village, v.center)) ?? townName(grid, village, race, v.center) };
  v.auto = true; v.founded = clock.tick;
  village.rivals.push(v);
  foundRealm(village, v, clock.tick);
  territorySystem(grid, village, clock.tick, true);
  if (race) { const text = race === 'neander' ? `Alguien del principio de los tiempos camina por la isla: empieza ${v.faction.name}, un grupo de neandertales` : race === 'elf' ? `Lejos de todos, un elfo eligió dónde plantar su semilla: empieza ${v.faction.name}, un bosque de elfos` : race === 'orc' ? `Lejos de todos, un orco eligió dónde parar: empieza ${v.faction.name}, un campamento de orcos` : race === 'dwarf' ? `Lejos de todos, un enano eligió dónde cavar: empieza ${v.faction.name}, un pueblo de enanos` : `Lejos de todos se instaló alguien de otro mundo: empieza ${v.faction.name}, un pueblo de ${RACES[race].plural}`; (v.log ??= []).push({ day: clock.day, text, w: 1 }); (village.log ??= []).push({ day: clock.day, text, w: 1 }); seenLog = village.log.at(-1); return v; }
  (v.log ??= []).push({ day: clock.day, text: `Nace el ${realmName(v)}` });
  (village.log ??= []).push({ day: clock.day, text: `Lejos de acá nace otro reino: el ${realmName(v)}`, w: 1 }); seenLog = village.log.at(-1);
  return v;
}
// El primer pueblo de la isla.
function firstTown(tx, ty, race) {
  village = foundVillage(world, grid, rng, true, { at: [tx, ty], settlers: [], bare: true, id: grid.lastTown != null ? nextTownId(grid, null) : 0 }); if (!village) return null;   // si ya hubo otros, con número nuevo: con el 0 de siempre, el que volvía de un pueblo que ya no existe se creía de este
  if (race) village.race = race;
  village.faction = { ...factionOf(village), name: (race ? null : reviveGhost(world, grid, null, village.center)) ?? townName(grid, null, race, village.center) };   // si ahí hubo una aldea, recupera su nombre
  village.rivals = []; village.godStart = clock.tick; village.auto = true;   // en modo Dios el pueblo crece solo: traza casas, granjas y talleres
  territorySystem(grid, village, clock.tick, true);
  return village;
}
// Volvió a ser quien era (Antídoto, Revivir, Reloj) y su pueblo ya no existe: se suma al que tenga cerca o empieza uno nuevo donde está. Sin esto iba a comer a un almacén que ya no está, y se trababa el juego.
function resettle() {
  const apart = grid.apart ?? [], L = [...(grid.astray ?? []), ...apart]; grid.astray = grid.apart = null; if (!L.length || grid.arena) return;   // apart: ya le dijeron que no (world/alone.js)
  for (const e of L) {
    const h = world.has(e, 'Person') && world.get(e, 'Home'), own = h && allVillages(village).find(v => (v.id ?? 0) === (h.village ?? 0) && v.storage != null && world.has(v.storage, 'Structure')); if (!h) continue;
    if (own && !apart.includes(e)) { h.storage = own.storage; continue; }
    const p = world.get(e, 'Position'), race = world.get(e, 'Person').race ?? null, px = Math.floor(p.x), py = Math.floor(p.y), land = grid.passable(px, py) ? [px, py] : nearestLand(grid, px, py, (x, y) => grid.passable(x, y), Math.max(grid.w, grid.h)); if (!land) continue;
    const beside = village && !apart.includes(e) ? townFor(...land, race) : null, near = beside && joins(world, village, beside, e, clock.tick) ? beside : null, town = near ?? (village ? newTown(...land, race) : firstTown(...land, race)); if (!town) continue;
    moveTo(world, town, e); world.get(e, 'Brain').nextThink = 0; paintFactions(world, village); countFolk();
    (town.log ??= []).push({ day: clock.day, text: near ? `${nameOf(world, e)} volvió y ya no queda nada de su pueblo: se queda a vivir acá` : apart.includes(e) ? `${nameOf(world, e)} no tiene cómo volver y no ${world.get(e, 'Sex')?.sex === 'F' ? 'la' : 'lo'} recibieron: empieza a vivir por su cuenta` : `${nameOf(world, e)} volvió y ya no queda nada de su pueblo: empieza de nuevo` });
  }
}
const aloud = (...a) => toast(...a);
function summonVillager(px, py, race = null, fell = false) {              // fell: salta de una nave que se cae (world/ship-crew.js): sin carteles
  const toast = fell ? () => {} : aloud; if (!fell) godAt = clock.tick;
  // la persona aparece donde se tocó (px, py); si ahí no se puede vivir, el pueblo se arma en la tierra firme más cercana
  const land = grid.passable(px, py) ? [px, py] : nearestLand(grid, px, py, (x, y) => grid.passable(x, y), Math.max(grid.w, grid.h));
  if (!land) { toast('En este mapa no hay tierra firme donde armar un pueblo'); return null; }
  const [tx, ty] = land, odd = tx !== px || ty !== py;
  const first = !village;
  let town = first ? null : townFor(tx, ty, race), founded = false;
  if (!first && !town) {                                               // lejos de todo pueblo: arman uno nuevo ahí
    town = newTown(tx, ty, race);
    if (!town) { toast('Ahí no puede vivir nadie: probá en tierra firme'); return null; }
    founded = true;
  }
  if (first) {
    if (!firstTown(tx, ty, race)) { toast('Ahí no puede vivir nadie: probá en tierra firme'); return null; }
  }
  town ??= village;
  let men = 0, women = 0;
  for (const p of world.query('Person', 'Health')) if ((world.get(p, 'Home')?.village ?? 0) === (town.id ?? 0) && lifeStage(world, p) !== 'young') world.get(p, 'Sex').sex === 'M' ? men++ : women++;
  const spot = odd ? [px, py] : first || founded ? (grid.nearbyTile(rng, tx, ty, 2) ?? [tx, ty]) : [tx, ty];
  const e = spawnAnimal(world, rng, 'human', spot[0], spot[1], { ageFrac: 0.2, sex: men <= women ? 'M' : 'F', race });
  assignHome(world, town, e);
  put(world.get(e, 'Inventory'), ...(race ? FIRST_FOOD[race] : ['berries', 3]));   // tres bocados cada uno
  if (first || founded) giveKit(world, town, e, clock.tick);                // y el primero, la carga de todos al hombro (world/arrival-kit.js)
  paintFactions(world, village);
  burst(spot[0] + 0.5, spot[1] + 0.3, 'dust');
  if (!fell) sound.chime(first); feats.did(race ?? 'persona'); if (first || founded) deedFounded(stats); lookFeats();
  if (race && (first || founded)) { toast(race === 'elf' ? `${nameOf(world, e)} empieza ${factionOf(town).name}: va a plantar su semilla y a traerle agua. Poné más elfos cerca para que crezca` : race === 'orc' ? `${nameOf(world, e)} empieza ${factionOf(town).name}: necesita madera para tallar su tótem. Poné más orcos cerca para que crezca` : race === 'dwarf' ? `${nameOf(world, e)} empieza ${factionOf(town).name}: va a cavar la boca de su túnel. Poné más enanos cerca para que crezca` : `${nameOf(world, e)} empieza ${factionOf(town).name}: va a levantar su cápsula con tierra y luz. Poné más aliens cerca para que crezca`, 4500); if (first) { tools.refresh(); (village.log ??= []).push({ day: clock.day, text: race === 'elf' ? `Un elfo llegó a la isla con una semilla en la mano: ${nameOf(world, e)}` : race === 'orc' ? `Un orco llegó a la isla: ${nameOf(world, e)}` : race === 'dwarf' ? `Un enano llegó a la isla: ${nameOf(world, e)}` : `Alguien de otro mundo llegó a la isla: ${nameOf(world, e)}`, w: 1 }); seenLog = village.log.at(-1); } }
  else if (founded) toast(`Lejos de todo pueblo, este aldeano funda ${factionOf(town).name}. Poné más aldeanos cerca: cuando sean tres van a hablar de cómo gobernarse`, 4500);
  if (first && !race) { toast('Llegó tu primer aldeano: necesita comida y juntar madera para armar el campamento', 4500); tools.refresh(); (village.log ??= []).push({ day: clock.day, text: `La vida humana llegó al mundo: ${nameOf(world, e)}` }); seenLog = village.log.at(-1); }
  if (odd && !fell) dropped(e, px, py, nameOf(world, e));
  villagers = count('human');
  return e;
}
// Los aliens que saltan de la nave nodriza o de un platillo que se cae (world/ship-crew.js).
const jumped = [];                                                      // saltan de a uno; la noticia los cuenta juntos
function crewDown(crew, tick, more) {
  for (const o of crew) { const e = summonVillager(o.tx, o.ty, 'alien', true); if (e == null) continue; jump(world, grid, e, o, rng, tick); jumped.push(nameOf(world, e)); }
  if (more) return; const names = jumped.splice(0);
  if (names.length) note1(names.length === 1 ? `${names[0]} saltó de la nave antes del choque` : `Saltaron de la nave antes del choque: ${names.join(', ')}`);
}
// Rótulo grande y destello de pantalla para lo que cambia la historia del mundo.
function epic(title, text) {
  const el = $('epic'); el.querySelector('h3').textContent = title; el.querySelector('p').textContent = text; el.hidden = false; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  clearTimeout(epic.t); epic.t = setTimeout(() => { el.hidden = true; }, 4600);
}
stage.addEventListener('contextmenu', e => e.preventDefault());         // sin el menú del navegador sobre el mapa
// Un toque elige lo que se VE debajo del puntero (render/pointed.js), en este orden: el ser o edificio dibujado justo ahí; uno pegado
// al puntero; la cosa del suelo que está ahí (madriguera, árbol, piedra…); el ser más cercano dentro del radio del dedo o del mouse;
// la cosa más cercana, y al final lo que es puro suelo (empedrado, tierra que levanta un topo, hielo, campo, montaña).
const slack = touch => (touch ? { tip: 9, r: 26 } : { tip: 3, r: 12 });   // en píxeles de la pantalla: un dedo tapa lo que toca, el mouse no
let paintedAt = 0;
const aim = (sx, sy) => pointed(sx, sy, viewW, viewH, ctx => paintBeings(ctx, viewW, viewH, paintedAt));
function pickAt(sx, sy, touch) {
  const ship = grid.nave && shipAt(grid, ...worldAt(sx, sy)); if (ship) return { k: 'nave', o: ship };   // vuela por encima de todo
  const see = aim(sx, sy), { tip, r } = slack(touch), on = see.exact?.k === 'cover' ? null : see.exact;
  if (on?.e != null && !on.k && cam.z >= HD_Z && world.has(on.e, 'Structure')) { const n = nestSeen(grid, ...worldAt(sx, sy), 0.3); if (n) return n; }   // el nido de golondrina bajo el alero de una casa
  const bed = see.exact ? null : nestUnder(...worldAt(sx, sy)); if (bed) return bed;   // el puntero está sobre el dibujo de un nido del suelo: ni la madre echada al lado ni la piedra vecina se lo roban
  const flat = on ?? see.near(tip) ? null : thingAt(sx, sy, 0), clear = !see.exact && (flat?.k === 'tree' || flat?.k === 'bush' || flat?.k === 'herb');   // clear: la copa que se aclaró para dejar ver al de atrás no se lo roba
  return on ?? see.near(tip) ?? (clear ? see.near(r) : null) ?? flat ?? see.near(r) ?? thingAt(sx, sy, r) ?? see.low ?? groundAt(sx, sy);
}
// Solo los que la mano puede levantar (ok): el que se ve debajo o el más cercano.
function beingAt(sx, sy, touch, ok) {
  const see = aim(sx, sy);
  return see.exact && see.exact !== COVER && ok(see.exact) ? see.exact : see.near(slack(touch).r, ok);
}
// Tocó en el mapa al Pie Grande que anda suelto: es un logro. El que se pone desde el menú no cuenta.
function met(e) { if (metBigfoot(world, e)) { feats.did('piegrande'); lookFeats(); } }
function selectAt(sx, sy, touch) {
  let t = pickAt(sx, sy, touch);
  if (t && (t.k ? t.o != null && t.k === thing?.k && t.o === thing.o : t.e != null && t.e === selected)) t = nestUnder(...worldAt(sx, sy)) ?? t;   // tocar de nuevo al que está echado encima de su nido muestra el nido
  const whole = t?.e != null && !t.k;          // (los huevos de un nido también tienen e, pero son una cosa)
  selected = whole ? t.e : null; thing = whole ? null : t; if (whole) met(t.e); showPanel(); chosen();
}
// Los huevos de las criaturas, donde están: el nido del pato o de la hembra de cocodrilo (con su madre), la nidada de la tortuga
// enterrada en la playa, la puesta de las ranas y los huevos de los peces en el agua.
// r: cuánto se perdona alrededor; con 0, solo encima del dibujo. CLUTCH: hasta dónde llega el de cada uno, y cuánto sube su medio.
const CLUTCH = { bad: [0.16, 0.16, 0], caiman: [0.85, 0.66, 0.2], duck: [0.62, 0.46, 0.12], turtle: [0.6, 0.38, 0], tortoise: [0.45, 0.3, 0] };
const nestUnder = (wx, wy) => { const b = bedNear(grid, clock.tick, wx, wy, 0); return b ? { ...b, k: 'cama' } : groundNest(wx, wy); };
const groundNest = (wx, wy) => { const c = clutchAt(wx, wy, 0); return c && CLUTCH[c.kind] ? c : null; };
const openNest = c => (c.k === 'caiman' ? !!c.nest?.done && !!c.nest.open : !c.eggs && !!c.tend);   // los huevos ya se abrieron y el nido todavía se ve
function clutchAt(wx, wy, r) {
  let best = null, bd = 1;
  const take = (x, y, o) => { const [rx, ry, up] = CLUTCH[o.kind] ?? [0.4, 0.4, 0], d = Math.hypot((x - wx) / Math.max(rx, r), (y - up - wy) / Math.max(ry, r)); if (d < bd) { bd = d; best = o; } };
  for (const c of grid.critters ?? []) {
    if (c.gone) continue;
    if (c.k === 'duck' && (c.eggs || c.tend) && c.nx != null) take(c.nx, c.ny, { k: 'clutch', kind: 'duck', o: c });
    if (c.k === 'caiman' && c.nest && (!c.nest.done || c.nest.open)) take(c.nest.x, c.nest.y, { k: 'clutch', kind: 'caiman', o: c });
  }
  const cs = grid.critterState ?? {};
  for (const b of cs.badEggs ?? []) if (b.x != null) take(b.x, b.y - 0.05, { k: 'clutch', kind: 'bad', o: b });
  for (const n of cs.tortNests ?? []) if (n.n > 0) take(n.x, n.y, { k: 'clutch', kind: 'tortoise', o: n });
  for (const n of cs.turtleNests ?? []) if (n.n > 0) take(n.x, n.y, { k: 'clutch', kind: 'turtle', o: n });
  for (const [L, list] of Object.entries(cs.spawn ?? {})) for (const s2 of list ?? []) take(s2.x, s2.y, { k: 'clutch', kind: 'frog', o: s2, L: +L });
  for (const e of cs.axoEggs ?? []) if (e.n > 0) take(e.x, e.y, { k: 'clutch', kind: 'axolotl', o: e, L: e.L });
  for (const [L, list] of Object.entries(cs.roe ?? {})) for (const s2 of list ?? []) if ((s2.n ?? 1) > 0) take(s2.x, s2.y, { k: 'clutch', kind: 'roe', o: s2, L: +L });
  return best;
}
function bergCard(b) {
  if (!bergsOf(grid).includes(b)) return null;
  const I = bergInfo(grid, b);
  if (I.flat) return withTiles({ img: lifeIcon('iceberg'), title: 'Placa de hielo', act: I.up ? `Arriba hay ${I.up}` : I.split ? 'Rajada por una explosión' : 'Flotando en el mar helado',
    body: '<p>Agua de mar congelada, con nieve arriba. Es chata y flota suelta entre las otras: el viento la empuja despacio. Mientras siga en el mar helado se vuelve a congelar; si queda afuera, se deshace.</p><p>Es la casa de las focas y los osos polares, que caminan y nadan de placa en placa. Los pingüinos se suben a descansar y a salvarse de las orcas. Todos van y vienen a la costa cuando quieren.</p>' },
  [res('water', 'Hielo', I.left / 100, '#8fd0ee', null, 'cuánto creció. Al 100% ya es una placa entera.')]);
  return withTiles({ img: lifeIcon('iceberg'), title: 'Iceberg', act: I.up ? `Arriba hay ${I.up}` : I.split ? 'Rajado por una explosión: otra lo parte' : I.stuck ? 'Encallado: tocó fondo' : 'Flotando a la deriva',
    body: `<p>Un pedazo que se desprendió de la costa helada ${I.days < 1 ? 'hoy' : I.days === 1 ? 'ayer' : `hace ${I.days} días`}. Casi todo el hielo está abajo del agua: lo que se ve es apenas la punta. Lo lleva la corriente y se derrite de a poco, más rápido cuanto más se aleja del frío.</p><p>Las focas y los pingüinos se suben a descansar y a salvarse de las orcas y los tiburones. Los osos polares, a esperar que se asome una foca.</p>` },
  [res('water', 'Hielo', I.left / 100, '#8fd0ee', null, 'cuánto le queda. Al final se derrite del todo.')]);
}
// Una línea para el panal y para el hormiguero: cuántas son, dónde están y qué guardan.
const hiveLine = h => { const F = hiveFolk(h, clock.tick); return `${F ? homeCount(F, ['abeja', 'abejas']) : many(h.bees, 'abeja', 'abejas')} · miel ${Math.floor(h.honey)} de ${h.kept ? KEPT_MAX : HONEY_MAX}`; };
const moundLine = a => { const T = isTermite(grid, a), F = T ? termiteFolk(a) : antFolk(a, clock.tick), name = T ? ['termita', 'termitas'] : ['hormiga', 'hormigas']; return `${F ? homeCount(F, name) : many(Math.round(a.ants), ...name)} · comida guardada ${Math.floor(a.food)}`; };
function webCard(q, img) {
  const F = webFolk(grid, q), c = { img, title: 'Tela de araña', ...webInfo(grid, q) };
  return withTiles(c, [res('bug', 'Arañas', null, '#c89a5a', F.n, 'cuántas viven en la tela ahora.', F.n === 1 ? 'Araña' : 'Arañas'), F.eggs ? res('egg', 'Huevos', null, '#f0e4c4', F.eggs, 'los que hay en la bolsa de seda.') : null], [F.n || F.eggs ? livesSec(F, ['araña', 'arañas']) : null]);
}
// Los nidos de aves y de pingüinos (v457): thing es { k: 'nest', s, x, y }, con s como lo pide nestFolk.
const NEST_CARD = {
  eagle: ['Nido de águila', 'Una plataforma de ramas en lo alto de un árbol. La pareja vuelve siempre al mismo nido.'],
  owl: ['Nido de búho', 'Los búhos no arman nido: usan uno viejo, que dejó otra ave. Ahí ponen los huevos, y duermen al lado.'],
  heron: ['Nido de garza', 'Lo arma la pareja con ramitas, para criar. Los padres traen la comida en el buche.'],
  vulture: ['Nido de buitre', 'Unas ramas sobre una repisa de la roca. Los padres traen la comida en el buche.'],
  parrot: ['Hueco de loro', 'Un agujero en el tronco. Adentro van los huevos y los pichones.'],
  toucan: ['Hueco de tucán', 'Un agujero en el tronco. Adentro van los huevos y los pichones.'],
  squirrel: ['Nido de ardilla', 'Una bola de ramitas, con musgo adentro, en una horqueta alta. La ardilla la lleva de a una ramita en la boca. Ahí duerme y ahí nacen sus crías.'],
  bare: ['Nido de ramas', 'Está vacío. Se lo puede quedar un búho, que no arma nido propio, una garza o un águila. Si nadie lo usa, con los días el viento lo deshace.'],
  swallow: ['Nido de golondrina', 'Una taza de barro, hecha bolita por bolita, pegada bajo un alero, a la roca o a un árbol.'],
  penguin: ['Nido de pingüino', 'Un redondel de piedritas. Los padres se turnan para darles calor a los huevos: si quedan solos mucho rato, se enfrían.'],
};
const birdPic = k => k === 'bare' ? landIcon('put_twig') : lifeIcon(k) ?? iconHD(k) ?? iconURL(k) ?? null;
const nestWhat = k => (k === 'penguin' ? ['pingüino', 'pingüinos'] : k === 'squirrel' ? ['ardilla', 'ardillas'] : ['ave', 'aves']);
function nestCard(t) {
  const F = nestFolk(grid, t.s), k = t.s.kind; if (!F) return null;
  return withTiles({ img: birdPic(k), title: NEST_CARD[k][0], act: F.built < 6 ? 'Lo está armando' : homeCount(F, nestWhat(k)) || 'Vacío ahora', body: `<p>${NEST_CARD[k][1]}</p>` },
    [res('pals', 'Viven acá', null, '#8fd45f', F.n, k === 'squirrel' ? 'los que duermen en este nido, también los que salieron.' : 'los padres y los pichones de este nido, también los que salieron.'), F.eggs ? res('egg', 'Huevos', null, '#f0e4c4', F.eggs, 'los que todavía no nacieron.') : null, F.lost ? res('egg', 'Perdidos', null, '#8a8f70', F.lost, 'los que no van a nacer: se rompieron, se pudrieron o no tenían cría.') : null], [livesSec(F, nestWhat(k))]);
}
// Los nidos y el panal que hay en un árbol, para la ficha del árbol.
function treeHomes(i, hive) {
  return [...nestsInTree(grid, i).map(({ s, F }, n) => { const r = livesSec(F, nestWhat(s.kind)); if (!r) return null; r[0] = 'viven' + n; r[1] = NEST_CARD[s.kind][0]; r[4] = birdPic(s.kind); return r; }), hive ? (r => { if (r) { r[0] = 'vivenpanal'; r[1] = hive.name; r[4] = birdPic('hive'); } return r; })(livesSec(hiveFolk(hive, clock.tick), ['abeja', 'abejas'])) : null];
}
// La cueva de un pulpo, en el fondo de la costa.
function octoDenCard(d) {
  if (!grid.critterState?.octoDens?.includes(d)) return null;
  const F = octoFolk(grid, d), crabs = d.mid.filter(m => m[0]).length, clams = d.mid.length - crabs, left = [crabs ? many(crabs, 'cangrejo', 'cangrejos') : '', clams ? many(clams, 'almeja', 'almejas') : ''].filter(Boolean).join(' y ');
  return withTiles({ img: birdPic('octopus'), title: 'Cueva de pulpo', act: homeCount(F, ['pulpo', 'pulpos']) || 'Vacía ahora',
    body: `<p>Un hueco que el pulpo cavó en la arena del fondo, con piedras que fue a buscar de a una para tapar la puerta. ${left ? `Al lado quedaron los restos de ${left} que comió.` : 'Todavía no hay restos de comida al lado.'}</p>${d.eggs ? '<p>La madre colgó los huevos del techo. Los limpia, les tira agua fresca y no come hasta que nacen.</p>' : F.n ? '' : '<p>Si nadie la ocupa, a los pocos días se llena de arena.</p>'}` },
  [res('home', 'Cavada', d.dig, '#c89a5a', null, 'cuánto le falta para estar terminada.'), res('rock', 'Piedras', null, '#a0a8b0', d.st, 'las que tapan la puerta.'), d.eggs ? res('egg', 'Huevos', null, '#f0e4c4', d.eggs, 'los que todavía no nacieron.') : null], [livesSec(F, ['pulpo', 'pulpos'])]);
}
// Los nidos de ramas y de pasto, los refugios y las cuevitas (world/beds.js): de quién es, si está en uso y cómo está.
const PILE = {
  ape: { title: 'Nido de gorila', what: ['gorila', 'gorilas'], stuff: 'Hojas', states: ['Frescas', 'Secas', 'Deshechas'], about: 'Ramas y hojas dobladas alrededor del cuerpo, para dormir. Cada gorila arma el suyo antes de que oscurezca, y la cría duerme en el de su madre. Lo usan una sola noche: a la mañana queda vacío y en unos días se deshace.' },
  sow: { title: 'Nido de jabalina', what: ['animal', 'animales'], stuff: 'Pasto', states: ['Fresco', 'Seco', 'Deshecho'], about: 'Un montón de pasto y ramitas. La madre lo junta de a bocados cuando le falta poco para parir, y ahí tiene a sus crías, tibias y escondidas, los primeros días.' },
};
const agoText = t => { const d = t / TICKS_PER_DAY; return d < 0.25 ? 'recién hecho' : d < 1 ? 'hecho hace unas horas' : d < 1.5 ? 'hecho hace un día' : `hecho hace ${Math.round(d)} días`; };
function pileCard(b) {
  const P = PILE[b.kind], o = b.o, F = pileFolk(world, b), old = clock.tick - o.at, n = Math.min(6, o.n ?? 6), raw = b.kind === 'ape' ? world.get(F.maker, 'Brain')?.job?.nest === o : n < 6 && F.maker != null, fresh = Math.max(0, 1 - old / (BED_DAYS[b.kind] * TICKS_PER_DAY));
  const who = F.maker != null ? displayName(world, F.maker) : null, asleep = F.inside.length;
  const pig = b.kind === 'sow' && F.maker != null && world.get(F.maker, 'Species').id === 'pig', state = P.states[fresh > 0.7 ? 0 : fresh > 0.4 ? 1 : 2];
  return withTiles({ img: icons[F.maker != null ? world.get(F.maker, 'Species').id : b.kind === 'ape' ? 'gorilla' : 'boar'], title: pig ? 'Nido de chancha' : P.title, act: raw ? `Lo está armando ${who}` : `${asleep ? 'En uso' : 'Vacío'} · ${agoText(old)}`, body: `<p>${P.about}</p>` },
    [raw ? res('build', 'Armado', n / 6, '#c89a5a', null, 'cuánto le falta para estar terminado.') : res('plant', P.stuff, fresh, fresh > 0.7 ? '#8fd45f' : '#c89a5a', null, 'cuánto le queda antes de deshacerse del todo.', state), res('bed', 'Acostados', null, '#d8b860', asleep, 'los que están echados adentro ahora.')],
    [F.n ? sec('viven', 'De quién es', who ?? 'Nadie ahora', `${who ? row('crown', asleep && F.inside.includes(F.maker) ? 'Está acá' : 'Salió', who) : row('pals', 'Ya no está', 'El que lo armó')}<div class="gen">${[...new Set([...(F.maker != null ? [F.maker] : []), ...F.inside])].map(beingBtn).join('')}</div>`) : sec('viven', 'De quién es', 'De nadie', row('leaf', 'Ya nadie lo usa', b.kind === 'ape' ? 'Cada noche arman uno nuevo' : 'La madre y sus crías se fueron'))]);
}
const LAIR_CARD = {
  crab: ['Cueva de cangrejo', ['cangrejo', 'cangrejos'], 'Un túnel que el cangrejo cavó en la arena, con las bolitas que sacó al lado. Adentro está fresco y húmedo, a salvo de las aves. Cada uno tiene la suya y echa al que se le instala muy cerca.'],
  scorpion: ['Cueva de escorpión', ['escorpión', 'escorpiones'], 'Un túnel chato en la arena, con la boca en forma de medialuna. De día espera adentro, a la sombra; de noche se para en la puerta a cazar lo que pase. Vive solo.'],
  lizard: ['Grieta de lagartija', ['lagartija', 'lagartijas'], 'Una rendija angosta donde entra justo ella. Pasa ahí la noche y los días de lluvia, y corre a meterse cuando algo la asusta. A la mañana sale a tomar sol.'],
  hedgehog: ['Refugio de erizo', ['erizo', 'erizos'], 'Un hueco con hojas secas, al reparo de una planta o de una piedra. Duerme ahí todo el día hecho una bola, y la hembra tiene ahí a sus crías.'],
};
function lairCard(b) {
  const [title, what, about] = LAIR_CARD[b.kind], F = lairFolk(grid, b), o = b.o, digging = b.kind === 'scorpion' && o.home == null;
  return withTiles({ img: birdPic(b.kind), title, act: digging ? 'La está cavando' : `${homeCount(F, what)}${b.kind !== 'crab' ? '' : o.s === 'mend' ? ' · la está arreglando' : o.seal ? ' · tapada para que no entre agua' : o.plug ? ' · tapada con arena' : (o.flood ?? 0) > 0.5 ? ' · se está inundando' : ''}`, body: `<p>${about}</p>${b.kind === 'crab' ? '<p>Cuando calienta el sol tapa la boca con arena para que no se seque, y la abre a la tarde. Si le entra mucha agua, del mar o de la lluvia, las paredes se aflojan y se derrumba.</p>' : ''}` },
    [res('pals', 'Viven acá', null, '#8fd45f', F.n, 'cuántos tienen acá su casa, los de adentro y los que salieron.'), digging ? res('dig', 'Cavada', Math.min(1, o.dug ?? 0), '#c89a5a', null, 'cuánto le falta para estar terminada.') : null, ...(b.kind === 'crab' ? [res('water', 'Agua adentro', o.flood ?? 0, '#58aab0', null, 'cuánta agua le entró. Casi llena, la arena se ablanda.', undefined, (o.flood ?? 0) > 0.5), res('dig', 'Paredes', 1 - (o.dmg ?? 0), '#c89a5a', null, 'qué tan firmes están. Si llegan a cero, la cueva se derrumba.', undefined, (o.dmg ?? 0) > 0.6)] : [])], [livesSec(F, what)]);
}
// El nido con los huevos ya abiertos: mientras salen las crías, y después, vacío, hasta que se deshace.
function hatchedCard({ kind, o }, img) {
  const croc = kind === 'caiman', [x, y] = croc ? [o.nest.x, o.nest.y] : [o.nx, o.ny], kids = (grid.critters ?? []).filter(c => !c.gone && c.k === kind && c.young && c.mom === o && !c.inMouth && Math.hypot(c.x - x, c.y - y) < 1), left = kids.filter(c => inEgg(c, clock.tick)).length;
  const who = croc ? ['cocodrilito', 'cocodrilitos'] : ['patito', 'patitos'];
  return withTiles({ img, title: croc ? 'Nido de cocodrilo' : 'Nido de pato', act: left ? 'Están naciendo' : kids.length ? 'Recién nacidos' : 'Vacío: ya nacieron',
    body: `<p>${croc ? 'La madre oyó chillar a sus crías desde adentro de los huevos y abrió el montículo. Las lleva al agua en la boca.' : 'La pata espera a que se sequen todos y los lleva caminando al agua.'}</p>` },
  [res('egg', 'Por salir', null, '#f0e4c4', left, 'los que todavía están adentro del huevo.'), res('heart', 'Afuera', null, '#8fd45f', kids.length - left, 'los que ya salieron y siguen en el nido.')], [kids.length ? sec('viven', 'Quiénes están', many(kids.length, ...who), `<div class="gen">${[o, ...kids].map(beingBtn).join('')}</div>`) : null]);
}
function clutchCard(t) {
  const o = t.o, now = clock.tick, days = at => { const d = (at - now) / TICKS_PER_DAY; return d <= 0 ? 'ya están naciendo' : d < 1 ? 'nacen en menos de un día' : `nacen en unos ${Math.round(d)} días`; };
  const eggs = (n, from, to) => [res('egg', 'Huevos', null, '#f0e4c4', n, 'cuántos quedan en el nido.'), res('life', 'Empollado', (now - from) / Math.max(1, to - from), '#f2c94c', null, 'cuánto avanzaron. Al llegar a 100% nacen.')];
  const lake = t.L != null ? grid.lakes?.[t.L]?.name : null, pic2 = k => lifeIcon(k) ?? iconHD(k) ?? iconURL(k) ?? null;
  if ((t.kind === 'duck' || t.kind === 'caiman') && !o.gone && openNest(o)) return hatchedCard(t, pic2(t.kind));
  if (t.kind === 'duck') {
    if (o.gone || !o.eggs) return null;
    const near = Math.hypot(o.x - o.nx, o.y - o.ny) < 0.8;
    return withTiles({ img: pic2('duck'), title: 'Nido de pato', act: `${many(o.eggs, 'huevo', 'huevos')} · ${days(o.hatch)}`,
      body: `<p>La pata armó el nido entre el pasto, en suelo seco, con plumas de su pecho, y lo empolla ella sola. ${near ? 'Ahora está sentada encima, dándoles calor.' : 'Ahora salió a comer: los huevos quedaron tapados con plumón.'} Cuando nacen, los patitos la siguen al agua el mismo día.</p>` }, eggs(o.eggs, o.laid ?? o.hatch - 3 * TICKS_PER_DAY, o.hatch), [livesSec(clutchFolk(o, near, o.eggs, 'La madre'), ['pata', 'patas'])]);
  }
  if (t.kind === 'caiman') {
    if (o.gone || !o.nest) return null;
    return withTiles({ img: pic2('caiman'), title: 'Nido de cocodrilo', act: `${many(o.nest.eggs, 'huevo', 'huevos')} · ${days(o.nest.hatch)}`,
      body: '<p>Un montículo de pasto y barro en la orilla: el pasto al pudrirse da calor y empolla los huevos. La madre no se aleja y ataca a cualquiera que se acerque. Cuando nacen, los cocodrilitos chillan y ella los lleva al agua.</p>' }, eggs(o.nest.eggs, o.nest.hatch - 4 * TICKS_PER_DAY, o.nest.hatch), [livesSec(clutchFolk(o, Math.hypot(o.x - o.nest.x, o.y - o.nest.y) < 1.5, o.nest.eggs, 'La madre'), ['cocodrilo', 'cocodrilos'])]);
  }
  if (t.kind === 'bad') return !grid.critterState?.badEggs?.includes(o) ? null : withTiles({ img: pic2(o.k), title: `Huevo de ${o.k === 'duck' ? 'pato' : 'cocodrilo'}`, act: o.why === 'broken' ? 'Roto: no va a nacer' : o.why === 'dud' ? 'Sin cría adentro: no va a nacer' : 'Podrido: no va a nacer', body: `<p>${whyBad(o)}. No todos los huevos de un nido llegan a nacer.</p>` }, []);
  const pale = n => { const d = paleEggs(o, n, now, t.kind === 'axolotl' ? AXO_HATCH : TICKS_PER_DAY); return d ? res('egg', 'Perdidos', null, '#dcdcd0', d, 'los que se pusieron blancos, con moho: esos no nacen.') : null; };
  if (t.kind === 'turtle') return withTiles({ img: pic2('turtle'), title: 'Nido de tortuga marina', act: `${o.n} huevos enterrados en la arena · ${days(o.at)}`,
    body: `<p>La tortuga salió del mar de noche, cavó un pozo en la arena seca y enterró los huevos. No vuelve: los empolla el calor de la arena${o.hot > 0.6 ? ' (esta playa está caliente: van a salir más hembras)' : ''}. Las tortuguitas salen todas juntas y corren al mar; en el camino las esperan los cangrejos y las águilas.</p>` }, eggs(o.n, o.at - 8 * TICKS_PER_DAY, o.at));
  if (t.kind === 'tortoise') return withTiles({ img: pic2('tortoise'), title: 'Nido de tortuga de tierra', act: `${o.n} ${o.n === 1 ? 'huevo enterrado' : 'huevos enterrados'} · ${days(o.at)}`,
    body: `<p>La hembra cavó el pozo con las patas de atrás, enterró los huevos, tapó todo y se fue. Los empolla el calor de la tierra${o.hot > 0.62 ? ' (está caliente: van a salir más hembras)' : o.hot < 0.38 ? ' (está fresca: van a salir más machos)' : ''}. Las primeras noches se huele y lo buscan los zorros, los jabalíes y las serpientes.</p>` }, eggs(o.n, o.laid, o.at));
  if (t.kind === 'frog') return withTiles({ img: pic2('frog'), title: 'Huevos de rana', act: `${frogEggs(o)} huevos en el agua${lake ? ` del ${lake}` : ''} · en unos dos días salen los renacuajos`,
    body: '<p>Una masa de huevitos transparentes con un punto negro, pegada a las plantas de la orilla. Los padres no los cuidan. De cada huevo sale un renacuajo; los patos y los peces se comen buena parte.</p>' }, [...eggs(frogEggs(o), o.at, o.at + 2 * TICKS_PER_DAY), pale(frogEggs(o))]);
  if (t.kind === 'axolotl') return grid.critterState?.axoEggs?.includes(o) && o.n > 0 ? withTiles({ img: pic2('axolotl'), title: 'Huevos de ajolote', act: `${o.n === 1 ? 'Queda 1 huevo' : `${o.n} huevos`}${lake ? ` en el ${lake}` : ''} · ${days(o.at + AXO_HATCH)}`,
    body: '<p>La hembra los pegó de a uno en las plantas y siguió su camino. Nadie los cuida y un pez puede comérselos. Los que se ponen blancos ya no nacen.</p>' }, [...eggs(o.n, o.at, o.at + AXO_HATCH), pale(o.n)]) : null;
  if (t.kind === 'roe') {
    const S = FISH_SP[o.sp ?? 0], L = grid.lakes?.[t.L], id = FISH_ID[o.sp ?? 0], T = fishTally(grid, L).by[o.sp ?? 0], hatch = o.at + 2 * TICKS_PER_DAY, dad = NEST[o.sp] && (grid.critters ?? []).find(c => c.gd > now && guardsRoe(c, o, L));
    const how = o.sp === 7 ? 'La hembra los puso en el medio del círculo que el macho dibujó en la arena.' : NEST[o.sp] ? 'La hembra los puso en el nido que el macho limpió en el fondo.' : S.sea ? 'Son transparentes y flotan en el agua, sin nadie que los cuide.' : o.sp === 5 ? 'Están pegados al fondo, y el macho no deja que nadie se acerque.' : 'Están pegados al fondo, en el agua baja, sin nadie que los cuide.';
    return withTiles({ img: pic2(id), title: `Huevos de ${S.name.toLowerCase()}`, act: `${o.n === 1 ? 'Queda 1 huevo' : `${o.n} huevos`} · ${days(hatch)}`,
      body: `<p>${how}${dad ? ' El macho los está cuidando: los abanica con las aletas y echa al que se arrima.' : ''} Cada huevo que se ve es un pez que puede nacer; muchos se los comen antes otros peces${S.sea ? '' : ' y los patos'}. ${S.sea ? 'En el mar' : `En el ${L.name}`} hay ${tallyText(T)} de esta especie.</p>` }, [...eggs(o.n, o.at, hatch), pale(o.n)], dad ? [livesSec(clutchFolk(dad, Math.hypot(dad.x - o.x, dad.y - o.y) < 1.5, o.n, 'El padre'), ['pez', 'peces'])] : null);
  }
  return null;
}
// Lo que está quieto y tiene ficha. px: cuántos píxeles de más se perdonan alrededor; con 0, solo si el puntero está encima.
function thingAt(sx, sy, px) {
  const [wx, wy] = worldAt(sx, sy), r = px / (TILE * cam.z), near = (x, y, rr) => Math.hypot(x - wx, y - wy) < Math.max(rr, r);
  if (cam.z >= HD_Z) for (const [i, o] of grid.mojones ?? []) if (near(i % grid.w + 0.5, ((i / grid.w) | 0) + 0.5, 0.5)) return { k: 'mojon', o: o.m };
  { const o = oreNear(wx, wy, Math.max(0.75, Math.min(r, 2.2))); if (o) return o; }
  const hv = (grid.hives ?? []).find(h => !h.dead && !h.kept && near(...hiveSeen(grid, h), 0.5)); if (hv) return { k: 'hive', o: hv };   // las del colmenar: se toca el colmenar
  const den = bedNear(grid, clock.tick, wx, wy, Math.min(0.6, r)); if (den) return { ...den, k: 'cama' };   // nidos de ramas y de pasto, refugios de erizo y cuevas de cangrejo y de escorpión
  const ah = (grid.anthills ?? []).find(a => !a.dead && near(a.x + 0.5, a.y + 0.55, 0.8)); if (ah) return { k: 'anthill', o: ah };
  { const q = cam.z >= HD_Z * 0.8 && webNear(grid, wx, wy, r); if (q) return { k: 'web', o: q }; }   // la tela de una araña
  if (cam.z >= HD_Z) { const n = nestSeen(grid, wx, wy, Math.max(0.42, Math.min(r, 0.6))); if (n) return n; }   // nidos de aves y de pingüinos
  { const d = (grid.critterState?.octoDens ?? []).find(d => near(d.x, d.y, 0.42)); if (d) return { k: 'octoden', o: d }; }   // la cueva de un pulpo
  { const cl = clutchAt(wx, wy, Math.max(0.4, r)); if (cl) return cl; }   // nidos y puestas: patos, tortugas, cocodrilos, ranas y peces
  let eg = null, ed = Math.max(0.4, r);                                      // huevos en el nido
  for (const e of world.query('Egg', 'Position')) { const p = world.get(e, 'Position'), d = Math.hypot(p.x - wx, p.y - wy); if (d < ed) { ed = d; eg = e; } }
  if (eg != null) return { k: 'egg', e: eg };
  const bw = burrowAt(grid, wx, wy, Math.max(0.7, r)); if (bw) return { k: 'burrow', o: bw };
  { const od = bearDenAt(grid, wx, wy, Math.max(1.1, r)); if (od) return { k: 'osera', o: od }; }
  { const tr = treeHit(wx, wy); if (tr) return tr; }                  // árboles, cactus, tocones, brotes, quemados y matas: se dibujan delante de la montaña, así que van antes que la mina y la cueva
  { const wk = wreckAt(grid, wx, wy); if (wk) return { k: 'wreck', o: wk }; }   // los restos de la nave nodriza
  { const i = Math.floor(wy) * grid.w + Math.floor(wx), t = grid.inside(Math.floor(wx), Math.floor(wy)) && (grid.built[i] === BUILD.TROUGH || grid.built[i] === BUILD.MANGER) && troughAt(grid, i); if (t) return { k: 'batea', o: t }; }   // el bebedero o el comedero
  const mn = (grid.coalMines ?? []).find(m => near(m.x + 0.5, m.y + 0.5, 1)); if (mn) return { k: 'mina', o: mn };
  const ck = (grid.caves ?? []).findIndex(c => near(c.x + 0.5, c.y + 0.2, 1.4)); if (ck >= 0) return { k: 'cave', o: grid.caves[ck], i: ck };
  const l = lilyAt(grid, wx, wy, Math.min(0.5, r)); return l ? { k: 'lily', o: l.c } : null;
}
// Lo que es puro suelo, si no hay nada encima: el hielo, el volcán, un campo, la montaña.
function groundAt(sx, sy) {
  const [wx, wy] = worldAt(sx, sy), fx = Math.floor(wx), fy = Math.floor(wy), i = fy * grid.w + fx;
  const b = bergAt(grid, wx, wy, 1.06); if (b) return { k: 'berg', o: b };
  const v = coneAt(grid, wx, wy); if (v) return { k: 'volcano', o: v };     // solo donde se ve el volcán, no todo lo que tiene cerca
  if (!grid.inside(fx, fy)) return null;
  if (grid.farm?.[i]) return { k: 'farm', i };
  const br = grid.bridges?.length ? bridgeAt(grid, wx, wy) ?? bridgeAt(grid, wx, wy - 0.4) : null; if (br) return { k: 'puente', o: br };
  if (grid.cone?.[i]) { const v = nearestVolcano(grid, wx, wy, CONE_R * 2); if (v) return { k: 'volcano', o: v }; }   // la ladera
  return cam.z >= 1.2 && isSierra(grid, i) ? { k: 'sierra', i } : null;    // la montaña misma
}
// ---- piedras, vetas y sierra: qué son y cuánto les queda ----
function oreNear(wx, wy, r) {
  let best = null, bd = r;
  for (const i of grid.oreList ?? []) { if (!grid.ore[i]) continue; const d = Math.hypot(i % grid.w + 0.5 - wx, ((i / grid.w) | 0) + 0.5 - wy); if (d < bd) { bd = d; best = i; } }
  return best == null ? null : { k: 'ore', i: best, d: bd + 0.3 };    // un animal igual de cerca gana
}
const oreHas = i => grid.oreLeft[i] * RESOURCES[ORE_ITEM[grid.ore[i]]].amount;
const oreMax = k => ORE_HITS[k] * RESOURCES[ORE_ITEM[k]].amount;
const minedBy = i => { for (const e of world.query('Brain', 'Person')) { const j = world.get(e, 'Brain').job; if (j?.tile === i && j.type.startsWith('Mine')) return nameOf(world, e); } return null; };
const orePic = i => { const w = digOf('ore' + i); if (!w) return null; return (w.url ??= (() => { const c = rockSprite(w, false), d = document.createElement('canvas'), g = d.getContext('2d'); d.width = d.height = 40; g.imageSmoothingEnabled = false; g.drawImage(c, 20 - c.width, 24 - c.height, c.width * 2, c.height * 2); return d.toDataURL(); })()); };
const ORE_CARD = {
  [ORE.ROCK]: ['#a9a6ad', 'Un pedazo de roca que asoma del suelo. Los aldeanos la pican para hacer casas, caminos, murallas y herramientas.', 'Cuando se termina, desaparece: la piedra no vuelve a crecer.'],
  [ORE.IRON]: ['#b07c62', 'Las franjas rojizas son óxido de hierro. Con el hierro la herrería hace hachas, picos y azadas que duran más.', 'La veta es limitada: cuando se termina, hay que buscar otra.'],
  [ORE.GOLD]: ['#e2b94c', 'Un hilo de oro que corre junto al cuarzo. Los aldeanos lo guardan como tesoro y lo usan para comerciar.', 'Hay muy poco en la isla y no se repone.'],
  [ORE.OBSIDIAN]: ['#8f80c0', 'Vidrio negro que se forma cuando la lava se enfría de golpe. Tiene un filo muy bueno para herramientas.', 'Se termina, y solo aparece más si el volcán vuelve a echar lava.'],
  [ORE.COAL]: ['#6a6a78', 'Franjas negras de carbón, restos de bosques de hace millones de años. Para sacarlo los aldeanos abren una mina al pie de la montaña. Sirve para la herrería y para calentar las casas donde hace frío.', 'Cuando se termina no vuelve.'],
};
const ownerLine = i => { const n = claimText(grid, village, i); return !village || !grid.claim ? '' : `<p>${n ? `Es de <b>${n}</b>. Si alguien de otro reino viene a sacarla, se ofenden.` : 'No es de nadie: la marca el primero que la trabaje.'}</p>`; };
function markCard(t) {
  const o = [...(grid.mojones ?? new Map()).values()].find(q => q.m === t.o); if (!o) return null;
  const v = villageById(village, o.v);
  return { img: markPic(grid.terrColors?.[o.v] ?? '#d23a4a', coldAt(grid, o.x, o.y)), title: 'Mojón', act: `Marca una veta de ${factionOf(v).name}`, body: '<p>Un montón de piedras con una tira del color del reino. Lo levanta quien encuentra hierro, oro u obsidiana en tierra de nadie, para que los demás sepan que esa veta ya tiene dueño.</p><p>Si dejan de trabajarla o la veta se termina, el mojón se cae.</p>' };
}
function oreCard(i) {
  const k = grid.ore[i]; if (!k) return null;
  const n = oreHas(i), max = oreMax(k), it = ITEM_NAMES[ORE_ITEM[k]], who = minedBy(i);
  let near = 0; for (const j of grid.oreList) if (grid.ore[j] === k) near += oreHas(j);
  return withTiles({ img: orePic(i), title: ORE_NAME[k], act: `${n === 1 ? 'Queda' : 'Quedan'} ${n} de ${it}${who ? ` · la está picando ${who}` : n < max ? ' · ya le sacaron una parte' : ' · sin tocar'}`,
    body: `<p>${ORE_CARD[k][1]} ${ORE_CARD[k][2]}</p><p>${k === ORE.ROCK ? 'En las piedras sueltas' : 'En las vetas'} de toda la isla ${near === 1 ? 'queda' : 'quedan'} ${near} de ${it}.</p>${ownerLine(i)}` }, [res('stone', cap(it), n / max, ORE_CARD[k][0], n, `lo que queda acá. Entera tenía ${max}.`)]);
}
// La montaña misma (las cuevas y el volcán tienen su ficha).
const isSierra = (grid, i) => { const x = i % grid.w, y = (i / grid.w) | 0; return onRock(grid, x, y) && !grid.ore?.[i] && !grid.cone?.[i] && !onCave(grid, x, y); };
function sierraCard(i) {
  if (!isSierra(grid, i)) return null;
  const img = orePic((grid.oreList ?? []).find(j => grid.ore[j] === ORE.ROCK)) ?? landIcon('raise'), who = minedBy(i), lava = !!grid.basalt?.[i], high = `Altura ${Math.max(0, Math.round((map.elev[i] - params.sea) / (1 - params.sea) * 3200))} m`;
  if (lava) return { img: landIcon('volcano'), title: 'Roca volcánica', act: 'Lava que se enfrió', body: '<p>Quedó donde pasó la lava. Con el tiempo se cubre de tierra y vuelve a crecer el pasto.</p>' };
  const what = '<p>La piedra de la montaña. Las franjas rojizas son hierro, las negras, carbón, y los hilos amarillos, oro.</p>';
  if (!canDig(grid, i)) return { img, title: 'Roca de la sierra', act: high, body: what };
  const left = quarryLeft(grid, i), n = left * RESOURCES.stone.amount;
  return withTiles({ img, title: left === QUARRY_LOADS ? 'Roca de la sierra' : left ? 'Cantera' : 'Cantera agotada',
    act: left ? `Quedan ${n} de piedra acá · ${who ? `la está picando ${who}` : left < QUARRY_LOADS ? 'ya le sacaron una parte' : high.toLowerCase()}` : 'No queda piedra para sacar',
    body: `${what}<p>Los aldeanos la pican desde el borde hacia adentro, cuando no les quedan piedras sueltas a mano. Lo que sacan no vuelve a crecer.</p>` }, [res('stone', 'Piedra', left / QUARRY_LOADS, ORE_CARD[ORE.ROCK][0], n, 'la que se puede sacar de esta casilla.')]);
}
// El árbol (o lo que queda de él) tocado: la copa ocupa unas 2,5 casillas arriba del pie; el más de adelante gana.
function treeHit(wx, wy) {
  let best = null, herb = null;
  const now = grid.tickNow ?? clock.tick, pad = Math.max(0.1, Math.min(0.6, 9 / (TILE * cam.z)));
  for (let ty = Math.floor(wy) + 3; ty >= Math.floor(wy) - 1; ty--) for (let tx = Math.floor(wx) - 1; tx <= Math.floor(wx) + 1; tx++) {
    if (!grid.inside(tx, ty)) continue;
    const i = ty * grid.w + tx, kind = treeAt(grid, i);
    if (grid.bush?.[i] && grid.grassMax?.(i) !== 0 && Math.abs(wx - tx - 0.5) < 0.6 && wy > ty - 0.2 && wy < ty + 1) return { k: 'bush', i, d: Math.hypot(wx - tx - 0.5, wy - ty - 0.4) };
    if (!grid.tree[i] && !grid.farm[i] && plantOf(grid, i)) {        // matas y girasoles: justo lo que ocupa su dibujo, y nada si no se ve
      const b = herbSeen(grid, i) ?? flowerSeen(grid, i);
      if (b && wx > b.x0 - pad && wx < b.x1 + pad && wy > b.y0 - pad && wy < b.y1 + pad) { const d = Math.hypot(wx - (b.x0 + b.x1) / 2, wy - (b.y0 + b.y1) / 2); if (!herb || d < herb.d) herb = { k: 'herb', i, ty, d }; }
    }
    if (lyingAt(grid, i) && Math.abs(wx - tx - 0.5) < 0.7 && wy > ty + 0.2 && wy < ty + 1.05) { const d = Math.hypot(wx - tx - 0.5, wy - ty - 0.65); if (!herb || d < herb.d) herb = { k: 'torn', i, ty, d }; }
    if (!kind) continue;
    const standing = grid.tree[i] || (grid.snag?.[i] && burntStage(grid, i, (grid.treeCutUntil[i] ?? 0) - now) === 'up');
    const left = (grid.treeCutUntil[i] ?? 0) - now, low = !standing && left > 0 && !grid.built[i] && !grid.farm[i] && !(left > SAPLING_TICKS && left <= ROT_TICKS && !grid.snag?.[i]) && !(grid.snag?.[i] && burntStage(grid, i, left) === 'gone');   // el tocón podrido no se ve
    const top = standing ? ty - 1.9 : left <= SAPLING_TICKS / 2 ? ty - 1.2 : ty + 0.2, half = standing ? 0.95 : 0.6;
    if ((standing || low) && Math.abs(wx - tx - 0.5) < half && wy > top && wy < ty + 1.05) {
      const d = 0.6 + Math.abs(wx - tx - 0.5) + Math.abs(wy - ty - 0.6) * 0.3;   // un animal cerca del dedo gana
      if (!best || ty > best.ty || (ty === best.ty && d < best.d)) best = { k: 'tree', i, ty, d };
    }
  }
  return herb && (!best || herb.ty >= best.ty) ? herb : best;
}
const TREE_NAME = { oak: 'Roble', birch: 'Abedul', pine: 'Pino', acacia: 'Acacia', palm: 'Cocotero', mesquite: 'Mezquite', ceiba: 'Ceiba', mahogany: 'Caoba', fern: 'Helecho gigante', baobab: 'Baobab', bush: 'Arbusto', ...Object.fromEntries(PLANTS.filter(p => p?.tree).map(p => [p.id, p.name])) };
// Lo que le cuelga a una planta ahora mismo, en palabras.
const GOT = i => { const p = plantOf(grid, i), n = Math.floor(grid.fruit?.[i] ?? 0); return !p ? '' : n ? `${n} ${n === 1 ? GOOD_ONE[p.item] : GOOD_NAMES[p.item]}` : ''; };
const plantText = p => `<p>${p.about} ${p.when}. ${p.use}</p>`;
const plantBar = i => { const p = plantOf(grid, i); return p ? [res(p.herb ? 'plant' : 'fruit', cap(GOOD_NAMES[p.item]), grid.fruit[i] / p.max, GOODS[p.item].color, Math.floor(grid.fruit[i] ?? 0), `lo que tiene para juntar ahora. Cargada llega a ${p.max}.`)] : []; };
const woodTile = () => res('wood', 'Madera', null, '#b07a45', RESOURCES.wood.amount, 'lo que da si lo talan.');
const nestTile = i => { const l = nestsInTree(grid, i), n = l.reduce((t, q) => t + q.F.n, 0); return l.length ? [res('home', l.length === 1 ? 'Nido' : 'Nidos', null, '#8fd45f', n, `cuántas aves tienen acá su nido, también las que salieron.`, n === 1 ? 'Ave en el nido' : 'Aves del nido')] : []; };
const BURNT_TEXT = { cotton: 'El fuego le quemó las hojas y los capullos y dejó las ramas negras. Rebrota desde abajo en unos días.', mint: 'Ardió todo lo que asomaba. Las raíces siguen vivas bajo la tierra: en unos días salen hojas nuevas.',
  shroom: 'Se quemó lo que asomaba. El hongo sigue vivo bajo la tierra: con la próxima lluvia vuelve a brotar.',
  chamomile: 'Se quemó entera. En el suelo quedaron sus semillas: en unos días nacen plantas nuevas.', aloe: 'Las hojas de afuera se quemaron. Las secas del pie protegen el tallo del calor: casi siempre se salva el corazón y de ahí salen hojas nuevas.' };
const SNAPPED = { wave: 'La quebró la gran ola', wind: 'La quebró el tornado', quake: 'La quebró el terremoto' };
const PULLED = { wave: ['La arrancó la gran ola', 'El agua la sacó con raíz y la dejó tirada acá.'], wind: ['La arrancó el tornado', 'El viento la sacó con raíz y la tiró acá.'], quake: ['La arrancó el terremoto', 'El suelo se abrió debajo, le soltó la raíz y quedó tirada acá.'] };
// La planta que la ola, el tornado o el terremoto arrancó de raíz y dejó tirada.
function lyingCard(i) {
  const t = lyingAt(grid, i); if (!t) return null;
  const name = PLANTS.find(p => p?.id === tornId(t.k))?.name ?? 'Arbusto de bayas', dry = isDry(grid, t);
  return { img: tornPic(grid, t), title: name, act: dry ? 'Tirada en el suelo, ya seca' : PULLED[t.w ?? 'wave'][0], body: `<p>${PULLED[t.w ?? 'wave'][1]}</p><p>Se va secando hasta que se deshace. Donde crecía, en unas semanas nace otra.</p>` };
}
function herbCard(i) {
  const p = grid.tree[i] ? null : plantOf(grid, i); if (!p) return null;
  const burnt = plantBurn(grid, i);
  if (burnt) return withTiles({ img: plantPic(grid, i, clock.tick), title: p.name, act: grid.fire?.[i] ? '¡Se está quemando!' : burnt === 'sprout' ? 'Rebrotando después del fuego' : 'Quedó negro por el fuego',
    body: BURNT_TEXT[p.id] ? `<p>${BURNT_TEXT[p.id]}</p>` : p.id === 'nopal' ? '<p>El fuego le quemó las espinas y le cocinó las pencas. La raíz sigue viva: en unos días saca pencas nuevas.</p>' : '<p>El fuego le quemó las espinas y le tostó la piel. Si no se le quemó el corazón, que está arriba, se recupera. Si no, se seca.</p>' }, plantBar(i));
  const torn = tornState(grid, i);
  if (torn) return withTiles({ img: plantPic(grid, i, clock.tick), title: p.name, act: torn === 'mend' ? 'Rebrotando de la raíz' : SNAPPED[tornBy(grid, i)], body: '<p>La raíz aguantó y sigue viva: en unos días vuelve a crecer. Hasta entonces no da nada para juntar.</p>' }, plantBar(i));
  return withTiles({ img: plantPic(grid, i, clock.tick), title: p.name, act: GOT(i) ? `Tiene ${GOT(i)}` : frostTile(grid, i) ? 'Con este frío no crece' : 'Nada para juntar ahora: está creciendo', body: `${plantText(p)}<p>${p.id === 'shroom' ? fungiText() + ' Al juntar las setas el hongo no se muere: vuelve a brotar del mismo lugar.' : grid.herb[i] ? 'Se cosecha sin arrancarla y vuelve a crecer de la raíz. Los aldeanos también la plantan cerca del pueblo.' : 'Crece solo en la pradera. Con las semillas, los aldeanos también lo siembran en el campo.'}</p>` }, plantBar(i));
}
const GROWS = 4 * TICKS_PER_DAY;               // lo que tarda un brote en ser grande (world/trees.js)
function treeCard(i) {
  const kind = treeAt(grid, i); if (!kind) return null;
  const img = treePic(grid, i, grid.tickNow ?? clock.tick), name = TREE_NAME[kind[0]] ?? 'Árbol', now = grid.tickNow ?? clock.tick, left = (grid.treeCutUntil[i] ?? 0) - now, days = n => `${Math.max(1, Math.round(n / TICKS_PER_DAY))} ${Math.round(n / TICKS_PER_DAY) <= 1 ? 'día' : 'días'}`;
  const hive = (grid.hives ?? []).find(h => !h.dead && h.y * grid.w + h.x === i);
  if (grid.tree[i]) {
    const fire = grid.fire?.[i], fp = FRUIT_SHAPES.has(kind[0]) && plantOf(grid, i);
    if (fp) return withTiles({ img, title: name, act: fire ? '¡Se está quemando!' : `${GOT(i) ? `Tiene ${GOT(i)}` : 'Sin fruta ahora'} · ${byHand(grid, i) ? 'plantado' : 'silvestre'}`,
      body: `${plantText(fp)}<p>Los aldeanos cosechan lo que falta en el almacén y guardan algunas para plantar más.${fp.item === 'olive' ? '' : `${eatersText(fp)}`}${hive ? ` Tiene un panal colgado (${hive.name}).` : ''}</p>` }, [...nestTile(i), ...plantBar(i), woodTile()], treeHomes(i, hive));
    return { img, tiles: [...nestTile(i), woodTile()], secs: treeHomes(i, hive), title: name, act: fire ? '¡Se está quemando!' : byHand(grid, i) ? 'Plantado' : 'Silvestre',
      body: `<p>${{ oak: 'Árbol de hoja ancha, de copa redonda y buena sombra.', birch: 'Tronco blanco y hojas finas que tiemblan con el viento. En la tierra nevada queda pelado.', pine: 'Siempre verde: aguanta el frío y la nieve. En la tierra nevada es casi el único árbol.', acacia: 'Copa ancha y plana que da sombra en la sabana seca.', palm: 'Crece en la arena, cerca del mar.', mesquite: 'Árbol bajo del desierto. Sus raíces bajan muchísimo hasta encontrar agua, y a su sombra crecen los cactus chicos.' }[kind[0]] ?? ''} Talado da 4 de madera y el tocón se pudre: los árboles nuevos nacen de las semillas de los que quedan en pie.${hive ? ` Tiene un panal colgado (${hive.name}).` : ''} Los pájaros se posan en él, los monos trepan y los animales buscan su sombra.</p>` };
  }
  const SLOW = ' Los cactus gigantes crecen lentísimo: otro tarda mucho en nacer, y hace falta uno en pie cerca que suelte semillas.</p>';
  if (grid.snag?.[i] && kind[0] === 'saguaro' && left > SAPLING_TICKS) return burntStage(grid, i, left) === 'up'
    ? { img, tiles: [], title: `${name} quemado`, act: 'Carbonizado, todavía en pie', body: '<p>Se le prendieron las espinas y el calor le cocinó la pulpa, que es casi toda agua. No rebrota: en unos días se cae.</p>' }
    : { img, tiles: [], title: `Tronco quemado de ${name.toLowerCase()}`, act: 'Deshaciéndose', body: `<p>La pulpa se deshizo y quedaron las varas de madera que lo sostenían.${SLOW}` };
  const seeds = '<p>Cuando se deshaga, puede nacer uno nuevo al lado, si queda algún árbol en pie cerca que suelte semillas.</p>';
  if (grid.snag?.[i] && left > ROT_TICKS) return { img, tiles: [], title: `${name} quemado`, act: 'Carbonizado, todavía en pie', body: `<p>El fuego le quemó las hojas y la corteza. No rebrota: en unos ${days(left - ROT_TICKS)} se cae y se va deshaciendo en la tierra.</p>${seeds}` };
  if (grid.snag?.[i] && left > SAPLING_TICKS) return { img, tiles: [], title: `Tronco quemado de ${name.toLowerCase()}`, act: 'Deshaciéndose en la ceniza', body: `<p>Lo que quedó del árbol quemado, tirado en el suelo.</p>${seeds}` };
  if (left > SAPLING_TICKS && kind[0] === 'saguaro') return { img, tiles: [], title: `${name} roto`, act: driedOut(left) ? 'Seco: quedaron las varas' : 'Quebrado',
    body: driedOut(left) ? `<p>La pulpa se secó y quedaron las varas de madera que lo sostenían. No rebrota.${SLOW}` : '<p>Se quebró: quedaron el pie y un pedazo tirado al lado. Por dentro es casi todo agua, así que la pulpa se seca en unos días y asoman las varas de madera que lo sostenían.</p>' };
  if (left > SAPLING_TICKS && kind[0] !== 'banana') return { img, tiles: [], title: `Tocón de ${name.toLowerCase()}`, act: `Se termina de pudrir en ${days(left - ROT_TICKS)}`, body: `<p>Es lo que quedó del árbol, cortado o quebrado. No vuelve a crecer de acá, salvo que lo cuiden los elfos.</p>${seeds}` };
  const st = growStage(left);
  return { img, tiles: [res('life', 'Días que faltan', Math.max(0, 1 - left / GROWS), '#8fd45f', Math.max(1, Math.round(left / TICKS_PER_DAY)), 'hasta que sea un árbol grande.')], title: st > 1 ? `${name} joven` : `Brote de ${name.toLowerCase()}`, act: `Árbol grande en ${days(left)}`,
    body: `<p>${st > 1 ? 'Ya tiene la forma de los suyos, pero le falta un tercio de la altura.' : 'Recién sale de la tierra.'} ${byHand(grid, i) ? 'Lo plantó alguien.' : grid.planted?.[i] >= 32 ? 'Nació solo, de la semilla de un árbol de por acá.' : ''}</p>` };
}
// Las casillas del mismo campo: vecinas y del mismo pueblo.
function fieldTiles(i) {
  const seen = new Set([i]), q = [i];
  while (q.length && seen.size < 500) { const k = q.pop(); for (const d of [1, -1, grid.w, -grid.w]) { const j = k + d; if (!seen.has(j) && j >= 0 && j < grid.farm.length && grid.farm[j] && fieldOwner(grid, j) === fieldOwner(grid, i) && Math.abs((j % grid.w) - (k % grid.w)) <= 1) { seen.add(j); q.push(j); } } }
  return seen;
}
// Ficha de un campo: en qué etapa está la casilla tocada, cuánto falta y de qué tamaño es el campo.
function farmCard(i) {
  const st = grid.farm[i], g = grid.growth[i];
  if (!st) return null;
  const seen = fieldTiles(i), n = seen.size;
  const crop = CROPS[grid.crop?.[i] ?? 0], other = st >= FARM.SOWN && crop.id !== 'wheat';
  const mul = growMul(grid), days = d => d < 1 ? 'menos de un día' : `unos ${Math.round(d)} días`;
  const act = st === FARM.ZONED ? 'Marcado: falta ararlo' : st === FARM.TILLED ? 'Arado: falta sembrarlo'
    : st === FARM.SOWN ? `${g < 0.1 ? 'Recién sembrado' : g < 0.3 ? 'Brotando' : g < 0.55 ? 'Matas chicas' : g < 0.8 ? (other ? 'Creciendo' : 'Trigo verde') : other ? 'Por madurar' : 'Espigando'} · ${Math.round(g * 100)}% · ${mul > 0 ? `cosecha en ${days((1 - g) * daysOf(grid.crop?.[i]) / mul)}` : 'con este frío no crece'}`
    : g > ROT_DAYS * 0.6 ? `¡Se está pasando! Se pierde en ${days(ROT_DAYS - g)}` : 'Maduro: listo para cosechar';
  let hurt = 0; for (const j of seen) hurt += cropHurt(grid, j);
  const pests = hurt / Math.max(1, n) > 0.02 ? ` · comido por plagas ${Math.round(cropHurt(grid, i) * 100)}%` : '';
  const named = o => factionOf(villageById(village, o)).name, mine = fieldOwner(grid, i), ground = grid.terr?.[i] ?? -1;
  const whose = !village || !grid.terr ? '' : `<p>Es de <b>${named(mine)}</b>${ground >= 0 && ground !== mine ? `, en suelo de ${named(ground)}. Si lo terminan de arar, ese pedazo pasa a ser de ${named(mine)}` : ''}.${st < FARM.SOWN && village ? ` ${worksText(grid, villageById(village, mine), i)}` : ''}</p>`;
  const eaten = hurt / Math.max(1, n), seen3 = Math.min(1, (grid.pollen?.[i] ?? 0) / VISITS), bloom = inBloom(grid, i);
  const bees = !crop.bloom || st < FARM.SOWN ? '' : `<p>${!crop.bees ? (bloom ? 'Está en flor y las abejas vienen a tomar néctar, aunque esta planta no las necesita para dar.' : '') : `Las abejas que visitan sus flores hacen que dé más: hasta ${Object.values(crop.out)[0] + crop.bees} por casilla en vez de ${Object.values(crop.out)[0]}. ${st === FARM.RIPE ? (seen3 >= 1 ? 'A esta la polinizaron bien.' : seen3 ? 'A esta la visitaron poco.' : 'A esta no llegó ninguna.') : bloom ? (seen3 ? 'Está en flor y ya pasaron abejas.' : 'Está en flor, pero todavía no pasó ninguna abeja.') : ''}`}</p>`.replace('<p></p>', '');
  return placeOf(null, { folk: null, what: 'Cómo es el campo', img: landIcon('farm'), tiles: [res('plant', st === FARM.RIPE ? 'Maduro' : 'Crecido', st === FARM.RIPE ? 1 : st === FARM.SOWN ? g : 0, '#8fd45f', null, 'cuánto creció la casilla que tocaste.'), res('home', 'Casillas', null, '#c89a5a', n, 'el tamaño de todo el campo.'), eaten > 0.02 ? res('bug', 'Plagas', eaten, '#e07a5a', null, 'cuánto del campo se comieron los bichos y los animales.', 'Comido', eaten > 0.2) : null], title: other ? `Campo de ${crop.name}` : 'Campo de trigo', act: act + pests,
    body: whose + bees + (crop.veg && other ? `<p>${crop.about} Cada casilla da ${Object.values(yieldOf(grid, i))[0]} y ${crop.out.vseeds} semillas para volver a sembrar. Tarda unos ${String(crop.days).replace(".", ",")} días en crecer. Maduro y sin cosechar, se pierde a los ${ROT_DAYS} días.</p>` : other ? `<p>${crop.id === 'sunflower' ? 'Los granjeros guardan semillas de los girasoles y las vuelven a sembrar. Cada casilla da 5 semillas, y con 5 la prensa hace 2 de aceite.' : 'Cada casilla da 4 de algodón, que ya trae las semillas adentro. Sirve para tejer abrigos y para las vendas del sanador.'} Se siembra solo cuando el pan está asegurado. Crece en unos ${GROW_DAYS} días. Maduro y sin cosechar, se pierde a los ${ROT_DAYS} días.</p>` : `<p>Los granjeros lo aran, lo siembran y lo cosechan: cada casilla da 6 de trigo (para el molino y el ganado) y 2 semillas. Crece en unos ${GROW_DAYS} días, más rápido con lluvia y en la pradera. Maduro y sin cosechar, se pierde a los ${ROT_DAYS} días. Ratones, conejos, gallinas sueltas, saltamontes y orugas se comen los brotes y las espigas: si se comen toda una casilla, hay que volver a sembrarla.</p>`) });
}
// Ficha de un pez que nada bajo el agua. Cada pez es parte de la población de su lago (o del mar): la ficha dice cuántos
// quedan, de qué viven y quién se los come.
const LAKE_FISH = [['Carpa', 'algas del fondo y renacuajos'], ['Trucha', 'carpas, alevines, renacuajos y ranas'], ['Carpa', 'algas del fondo y renacuajos']];
const SEA_FISH_KINDS = [['Sardina', 'algas'], ['Caballa', 'sardinas'], ['Lisa', 'algas del fondo de la costa']];
function fishCard(f) {
  const L = f.L, sea = !!L.sea, cs = grid.critterState, hour = hourOf(clock.tick);
  const [name, eats] = (sea ? SEA_FISH_KINDS : LAKE_FISH)[Math.floor(hash(f.tx, f.ty, sea ? 64 : L.id + 65) * 3)];
  const sex = hash(f.tx + f.k, f.ty, 66) < 0.5 ? 'Macho' : 'Hembra';
  const act = f.jump ? 'Saltó fuera del agua y vuelve a caer: a la mañana temprano y al atardecer se los ve saltar' : hour < 5 || hour > 21 ? 'Quieto cerca del fondo: de noche descansa' : (hour < 8 || hour > 17) ? 'Comiendo: al amanecer y al atardecer comen más, cerca de la superficie' : f.n > 1 ? 'Nada con su cardumen' : 'Nada despacio entre las plantas del fondo';
  if (sea) {
    const pct = Math.round((cs?.seaFish ?? 0.85) * 100);
    return withTiles({ img: lifeIcon('fish') ?? iconURL('fish') ?? null, title: `${name} (pez de mar)`, sub: `${sex} · cerca de la costa`, act,
      body: `<p>Come ${eats}. Los peces de la costa son una población: se los comen los tiburones y las águilas, y los pescan los aldeanos con sus botes. El mar abierto trae cardúmenes nuevos de a poco, pero si se pesca más de lo que se repone, escasean, los tiburones pasan hambre y se ven menos peces.</p>` },
      [res('fish', 'Peces en la costa', pct / 100, pct < 30 ? '#e07a5a' : '#6ab0e0', null, 'cuántos hay cerca de la costa, contra los que entran.', 'Peces', pct < 30)]);
  }
  const cap = Math.max(1, fishCap(L)), n = Math.floor(L.fish ?? 0);
  const when = ['Época de desove', 'Los alevines crecen', 'Engordan', 'Comen y descansan'][phaseOf(clock.tick)];
  return withTiles({ img: lifeIcon('fish') ?? iconURL('fish') ?? null, title: name, sub: `${sex} · ${L.name} · ${n} ${n === 1 ? 'pez' : 'peces'}`, act: `${act} · ${when}`,
    body: `<p>Come ${eats}. Los peces de este lago nacen de los que hay: desovan una vez por año (las carpas, dos si sobra lugar), y nacen más si hay renacuajos para comer y lugar en el lago. Se los comen las águilas y los pescan los aldeanos; si el lago se seca, mueren todos; si se pescan todos, queda vacío para siempre.</p>` },
    [res('fish', 'Peces en el lago', n / cap, n < cap * 0.3 ? '#e07a5a' : '#6ab0e0', n, `los que hay ahora. En este lago entran ${cap}.`, 'Peces', n < cap * 0.3), res('water', 'Agua', L.level / 100, '#5a9ad8', null, 'qué tan lleno está el lago.', 'Agua', L.level < 35)]);
}
// Las cuevas, oseras y madrigueras arman su texto en world/: un párrafo de qué es y otros «Título: detalle», que acá van cada uno a su sección.
const DEN_SECS = [[/^(Despensa|Todavía no tiene)/, 'despensa', 'Despensa'], [/^Lo que pasó/, 'historia', 'Historia'], [/^A esta camada/, 'come', 'Comen']];
const DEN_ICON = { despensa: 'chest', historia: 'scroll', come: 'meat', quejas: 'alarm' };
function denSecs(html) {
  return [...html.matchAll(/<p class="why">(.*?)<\/p>/gs)].filter(([, t]) => !/^(Viven? acá|Acá vive|De quién es|La dueña)/.test(t)).map(([, t]) => { const [, k, name] = DEN_SECS.find(d => d[0].test(t)) ?? [0, 'quejas', 'Quejas'], text = t.replace(/^(Despensa|Lo que pasó): /, '').replace(/^./, c => c.toUpperCase()); return sec(k, name, split(text)[0], rows(DEN_ICON[k], text)); });
}
const DEN_TILES = { Cavada: ['dig', 'cuánto llevan cavado. Con 100% está terminada.'], Despensa: ['food', 'la comida guardada adentro, contra la que entra.'], Rota: ['crack', 'cuánto se derrumbó. La arreglan cavando de nuevo.'], Cama: ['bed', 'el pasto y las hojas que juntó para dormir.'], Techo: ['home', 'qué tan firme está el techo.'] };
const denParts = (c, F, what = ['animal', 'animales']) => ({ title: c.title, act: c.act, tiles: [res('pals', 'Viven acá', null, '#8fd45f', F.n, 'cuántos tienen acá su casa, los de adentro y los que salieron.'), ...c.bars.map(([l, v, color]) => res(DEN_TILES[l][0], l, v, color, null, DEN_TILES[l][1], l, l === 'Rota'))], secs: [livesSec(F, what), ...denSecs(c.body)], body: c.body.replace(/<p class="why">.*?<\/p>/gs, '') });
// Las necesidades de una criatura que todavía no tiene mente propia (recién aparecida).
const vitalTiles = o => vitalsOf(o, clock.tick) && livingTiles([LIFE.hp(o.vh, m => m), LIFE.food(o.vf, m => m), LIFE.nrg(o.ve, m => m), LIFE.sleep(o.vs ?? 1, m => m), LIFE.water(o.vw ?? 1, m => m)]);
const termitePics = new Map(), termitePic = a => { const v = termiteLook(a); if (!termitePics.has(v)) termitePics.set(v, termiteFrame(v).toDataURL()); return termitePics.get(v); };
const critterPic = k => { const id = { pfish: 'fish' }[k] ?? k; return lifeIcon(id) ?? iconHD(id) ?? iconURL(id) ?? null; };
// Ficha de lo tocado (o null si ya no está: el pato se fue, la mariposa murió...): nombre, qué hace y, en el detalle, qué es.
// Lo que le dejó la radiación (world/mutants.js): una sección más de la ficha.
const radSec = (mut, scar, fem) => { const t = radText(mut, scar, fem); return t ? sec('rad', 'Radiación', split(t)[0], rows(stateURL('radiacion'), t), stateURL('radiacion')) : null; };
function thingCard(t) {
  const pic = (k, ill = null) => lifeIcon(k, ill) ?? iconHD(k) ?? iconURL(k) ?? null;
  const card = (html, img) => {
    if (!html) return null;
    const m = /^<strong>(.*?)<\/strong>(.*)$/s.exec(html) ?? [null, '', html], parts = m[2].split(' · ').filter(Boolean);
    const three = parts.length > 2, rest = parts.slice(three ? 2 : 1);   // dónde está (debajo del nombre), qué hace y, en el detalle, qué es
    return { img, title: m[1], sub: three ? parts[0] : null, act: three ? parts[1] : parts[0], body: rest.length ? `<p>${rest.join(' · ')}</p>` : null };
  };
  if (t.k === 'towns' || t.k === 'town' || t.k === 'jobs' || t.k === 'asks' || t.k === 'topic') return village && townThing(t);
  if (t.k === 'goods') {                                            // lo que tiene un reino
    const G = village && realmGoods(world, grid, village, t.id); if (!G) return null;
    t.id = G.id; return goodsCard(G, { who: e => ({ face: portraitOf(e), name: nameOf(world, e) }) });
  }
  if (t.k === 'realm') {                                            // cómo se lleva un reino con los demás
    const d = village && realmTies(world, grid, village, t.id, clock.tick); if (!d) return null;
    t.id = d.cap.id ?? 0;                                             // si ese reino ya no existe, muestra el de la primera capital
    return realmCard(d, { trips: d.trips.map(q => ({ ...q, face: portraitOf(q.who), name: nameOf(world, q.who), now: (l => l[0].toLowerCase() + l.slice(1))(world.get(q.who, 'Brain').label || 'Descansa') })), root: village.id ?? 0, img: d.king != null ? portraitOf(d.king) : townIcon('camp'), ruler: d.king == null ? '' : d.cap.race ? cap(rulerText(world, d.cap, d.king).replace(/^(el|la) /, '')) : `${cap(rankLabel(world, d.king))} ${nameOf(world, d.king)}`, need: needText(world, village, d.cap) });
  }
  const o = t.o;
  // Sexo y edad, como en la ficha de los animales grandes (las abejas y hormigas que salen son obreras: todas hembras).
  const withSex = (c, sx, kid) => {
    if (!c || !sx) return c;
    const age = o.age ?? (o.born != null ? clock.tick - o.born : null);   // su edad (la misma cuenta que la de los animales grandes)
    const s = `${sx === 'M' ? 'Macho' : 'Hembra'}${kid != null ? ` · ${o.young ? kid : sx === 'M' ? 'adulto' : 'adulta'}` : ''}${age != null ? ` · ${daysOld(age)}` : ''}`;
    c.sub = c.sub ? `${s} · ${c.sub}` : s; return c;
  };
  // La ficha de un ser vivo: cuadros de necesidades y secciones plegables (cómo está, qué piensa,
  // su grupo, qué come, cómo es, sus sentidos, su vida y qué es).
  const AQUA_K = new Set(['duck', 'frog', 'caiman', 'crab', 'shark', 'whale', 'orca', 'krill', 'pfish', 'tadpole', 'turtle', 'heron', 'seaotter', 'octopus', 'axolotl', 'urchin', 'clam', 'coral']);
  const FIXED = new Set(['coral', 'clam', 'urchin', 'krill']);              // no pelean con nadie
  const board = (c, o, kid) => {
    if (!c || !o.mi) return c;
    const fem = o.sex === 'F', ga = (m, f) => fem ? f : m, days = t => Math.floor(t / TICKS_PER_DAY), tick = clock.tick;
    const m = mindOfC(o), words = traitWords(m, fem), mem = memorySummary(o, tick), S = sensesOf(o);
    const years = livesYears(o), age = o.age ?? (o.born != null ? tick - o.born : null);
    const sexW = o.sex ? (o.sex === 'M' ? 'Macho' : o.sex === 'H' ? 'Macho y hembra a la vez' : 'Hembra') : null, stage = kid ? (o.young ? kid : ga('adulto', 'adulta')) : null;
    const was = c.sub; c.sub = [sexW, stage, age != null ? years ? ageText(age) : daysOld(age) : null, o.age != null ? `generación ${o.gen ?? 0}` : null].filter(Boolean).join(' · ');
    // Dónde está o qué hace cambia a cada rato: va en el renglón de lo que hace, y el de abajo del nombre queda quieto.
    if (was) c.act = !c.act ? was : /^(cazó|\d)/.test(c.act) ? `${was}<small>${cap(c.act)}</small>` : `${c.act}<small>${cap(was)}</small>`;
    if (o.k === 'krill' && o.n) c.sub += ` · vale por ${Math.round(o.n).toLocaleString('es')} krill`;
    if (o.mad?.z) return { ...c, act: o.mad.rise > tick ? 'Se desplomó: algo le está cambiando el cuerpo' : o.mad.foe != null ? 'Busca a quién morder' : 'Camina sin rumbo, a los tropezones', tiles: livingTiles([LIFE.hp(o.vh ?? 1, ga)], Z_MEANS), body: null, top: null, tags: stateTags(null, ga, { soul: o }),
      secs: [zombieSec(o, fem), c.body ? sec('es', 'Qué es', firstLine(c.body), points(c.body)) : null] };   // ya no tiene hambre, ni recuerdos, ni planes que mostrar
    if (o.wk && c.act) c.act = c.act.replace(/durmiendo/i, ga('despierto, descansando', 'despierta, descansando'));   // está en su lugar de dormir, pero sin sueño
    const asleep = dozing(o), felt = asleep ? null : critterFelt(o, fem, clock.tick);
    c.tiles = livingTiles([LIFE.hp(o.vh ?? 1, ga), LIFE.food(o.vf ?? 1, ga), LIFE.nrg(o.ve ?? 1, ga), FIXED.has(o.k) ? null : LIFE.sleep(o.vs ?? 1, ga, asleep), AQUA_K.has(o.k) ? null : LIFE.water(o.vw ?? 1, ga), hasFatTile(o) ? LIFE.fat(fatOf(o), ga) : null, ...(o.k === 'coral' ? coralTiles(o) : []), coldBlooded(o.k) && !(o.k === 'turtle' && o.young) ? heatTile(o, ga) : feelsHeat(o.k) ? heatCell(grid, o.k, o, o, clock.hour, ga) : bugCell(grid, o, clock.hour, ga),
      o.age != null && o.agemax ? lifeTile(o.k, o.e, o.age, o.dies && o.born != null ? o.dies - o.born : o.agemax, ga, { x: o, years, young: !!o.young }) : null,
      hasBody(o) ? calmTile(vitalOf(world, o.e)?.stress ?? 0, ga, whyTense(vitalOf(world, o.e), fem)) : null],
    { ...MEANS, ...(o.k === 'coral' ? CORAL_MEANS : null), warm: HEAT_MEANS, fat: o.k === 'whale' ? 'la grasa que guardó: con eso aguanta los viajes largos sin comer y le da leche a su cría.' : o.k === 'turtle' && fem && !o.young ? 'la grasa que junta para poner huevos. Cuando tiene bastante, sale una noche a la playa; si pasa hambre, también vive de ella.' : MEANS.fat });
    const top = (Array.isArray(o.why) ? o.why[0]?.[0] : null) ?? feelings(o, tick, clock.isNight)[0]?.[0], say = voiceThought(world, { c: o }, tick) || risenThought(world, o, tick, fem) || luckThought(world, o, tick, fem) || (hasBody(o) && vitalThought(world, o.e, tick, fem)) || thoughtC(o, tick, top);
    const plan = planText(o, tick), wants = critterWants(o, tick, clock.isNight), rel = [o.k === 'coral' ? coralSelf(o, tick) : '', o.k ? troopText(grid, o, tick) || whaleText(grid, o, tick) || orcaText(grid, o) || shoalText(grid, o, tick) || duckText(grid, o, tick) : '', o.k ? relationsText(o, grid.critters, tick) : '', o.k ? critterEthText(o, tick, grid.critters) : '', o.k ? kithText(world, o, tick) : ''].filter(Boolean).join(' · ');
    const sight = Math.round(sightC(o, clock.isNight)), desc = c.body ? c.body.replace(/<[^>]+>/g, '') : '';
    c.secs = [
      zombieSec(o, fem), toxSec(o, fem), hasBody(o) ? plagueSec(o.e, fem) : null, hasBody(o) || felt ? moodSec(hasBody(o) ? o.e : null, fem, '', felt) : null,
      thinkSec({ say, plan, wants, cue: o.pose && tick < o.pose.until ? bodyText(o.pose) : '', learnt: lessonsText(o, tick), more: itchRow(o.kr?.morph ? null : o.kr) + voiceRows({ c: o }) }),
      backSec(o, fem), luckSec(o), radSec(o.mut, o.scar, fem),
      rel ? sec('grupo', 'Su grupo', cap(rel.split(/[,;.·]/)[0]), rows('pals', rel)) : null,
      o.k === 'tadpole' && tadFood(o) ? sec('come', 'Qué come', ...tadFood(o).map((t, i) => i ? rows('algae', t) : t), cardIcon('algae')) : foodSec(o, idOf(o)),
      homeSec(o.k, o, o),
      sec('como', 'Cómo es', (words.length ? words : [ga('tranquilo y parejo', 'tranquila y pareja')]).join(', '), poles(m, ga) + driftRows([waysText(o, fem, tick), driftText(o, fem)].filter(Boolean).join('; '))),
      FIXED.has(o.k) ? null : mettleSec(o, fem), FIXED.has(o.k) || o.e == null ? null : organSec(o.k, o.e),
      sensesSec({ sight, front: S.hunter, night: clock.isNight && !S.noct, ear: Math.round(hearC(o)), nose: NOSE[o.k], mem, extra: noseLine(o, o.k, o), map: mapList(o, o, o.k) }),
      o.age != null ? sec('vida', 'Su vida', `${years ? `${ageText(o.age)} de ${spanText(o.agemax, true)}` : `${days(o.age)} de ${days(o.agemax)} días`} · ${kidsText(o.fam?.[3]).toLowerCase()}`,
        `${lifeRows(o.k, o.e, o.age, o.agemax, { x: o, years })}${row('egg', kidsText(o.fam?.[3]))}${o.k === 'krill' && o.n ? row('pals', `Vale por ${Math.round(o.n).toLocaleString('es')} krill`) : ''}
        ${o.k === 'krill' ? rows('info', 'Un enjambre de krill son miles de bichitos iguales. Cada uno de estos representa a muchos, que nacen, comen y mueren juntos. Cuando una ballena o una sardina come, le saca unos cuantos.') : ''}`) : null,
      desc ? sec('es', 'Qué es', firstLine(c.body), points(c.body)) : null,
    ];
    c.tags = [...stateTags(hasBody(o) || o.luck || o.reborn ? o.e : null, ga, { cold: coldBlooded(o.k) && !(o.k === 'turtle' && o.young) ? o : null, heat: feelsHeat(o.k) ? o : null, asleep, rad: o.mut || o.scar > 0, felt, soul: o }), c.tags].flat();
    c.body = null; c.top = voiceTop({ c: t.o, bug: t.k === 'bug' });
    return c;
  };
  if (t.k === 'critter' && o.k === 'fish' && o.src && !o.src.gone) return thingCard({ ...t, o: o.src });   // el que saltó: es uno de los peces de verdad (su ficha)
  if (t.k === 'critter' && o.k === 'fish' && grid.lakes?.[o.L]) return fishCard({ L: grid.lakes[o.L], tx: Math.floor(o.x), ty: Math.floor(o.y), k: 0, n: 1, jump: true });   // el que salta es uno de los peces del lago (o del mar)
  if (t.k === 'critter' && !o.gone && grid.critters?.includes(o)) {
    const img = pic(o.k === 'coral' && o.s !== 'drift' ? `coral${o.f}${o.tint ?? 0}` : o.k === 'pfish' ? FISH_ID[o.sp ?? 0] : o.k === 'tadpole' ? `tadpole${tadStage(o)}` : o.k === 'stranded' ? o.what : kidPic(o), o.k === 'stranded' ? null : illOf(o));
    const kid = o.k === 'beetle' ? 'larva' : o.k === 'swallow' || o.k === 'owl' || o.k === 'eagle' || o.k === 'vulture' || o.k === 'heron' || o.k === 'parrot' || o.k === 'toucan' || o.k === 'penguin' ? 'pichón' : o.k === 'polar' ? 'osito' : o.k === 'duck' ? 'patito' : o.k === 'frog' ? 'ranita' : o.k === 'turtle' || o.k === 'tortoise' ? 'tortuguita' : o.k === 'crab' ? 'cangrejito' : o.k === 'octopus' ? 'pulpito' : o.k === 'axolotl' ? 'ajolotito' : o.k === 'urchin' ? 'ericito' : o.k === 'clam' ? 'almejita' : o.k === 'coral' ? (o.s === 'drift' ? 'cría' : 'colonia joven') : o.k === 'scorpion' ? 'escorpioncito' : o.k === 'monkey' ? 'monito' : o.k === 'jaguar' ? 'cachorro' : o.k === 'pfish' ? 'alevín' : o.k === 'tadpole' ? 'renacuajo' : o.k === 'whale' ? 'ballenita' : o.k === 'krill' ? 'larva' : 'cría';
    const c = o.mi ? board(card(critterInfo(grid, o), img), o, kid) : withSex(withTiles(card(critterInfo(grid, o), img), vitalTiles(o)), o.sex, kid);
    if (c && inItsNest(o)) c.whole = nestScene(o);                       // el pichón se ve en su nido
    return c;
  }
  if (t.k === 'bug' && !o.gone && grid.bugs?.includes(o)) {
    const img = pic(o.s === 'pupa' && (o.k === 'wriggler' || o.k === 'maggot') ? o.k + 'Pupa' : kidPic(o));
    if (o.mi) { const c = board(card(bugInfo(grid, o), img), { ...plain(o), sex: o.sex ?? ((o.k === 'bee' || o.k === 'ant') && o.s !== 'wing' ? 'F' : null) }, null); return c; }
    return withSex(withTiles(card(bugInfo(grid, o), img), vitalTiles(o)), o.sex ?? ((o.k === 'bee' || o.k === 'ant') && o.s !== 'wing' ? 'F' : null));
  }
  if (t.k === 'hive') return o.dead || !grid.hives?.includes(o) ? null : withTiles({ img: pic('hive'), title: o.name, act: hiveLine(o), body: '<p>Panal silvestre colgado de un árbol de hoja: las abejas juntan néctar de las flores y hacen miel. Los osos la roban y los aldeanos la cosechan.</p>' }, [res('bug', 'Abejas', o.bees / BEES_MAX, '#f2c94c', o.bees, 'cuántas viven en el panal, las de adentro y las que salieron.'), res('honey', 'Miel', o.honey / HONEY_MAX, '#e8a33a', Math.floor(o.honey), 'la que hay guardada ahora.'), (o.angry ?? 0) > clock.tick ? res('calm', 'Calma', 0.12, '#e07a5a', 'No', 'las molestaron: pican a cualquiera que se acerque.', 'Enojadas', true) : res('calm', 'Calma', 1, '#8fd45f', 'Sí', 'nadie las molesta. Si les roban la miel, salen a picar.', 'Tranquilas')], [livesSec(hiveFolk(o, clock.tick), ['abeja', 'abejas'])]);
  if (t.k === 'web') return o.gone || !grid.webs?.includes(o) ? null : webCard(o, pic('spider'));
  if (t.k === 'clutch') return clutchCard(t);
  if (t.k === 'nest') return nestCard(t);
  if (t.k === 'octoden') return octoDenCard(o);
  if (t.k === 'cama') { const b = bedNow(grid, clock.tick, t); return !b ? null : b.kind === 'ape' || b.kind === 'sow' ? pileCard(b) : lairCard(b); }
  if (t.k === 'berg') return bergCard(o);
  if (t.k === 'egg') {
    if (!world.has(t.e, 'Egg')) return null;
    const g = world.get(t.e, 'Egg'), left = g.hatchAt - clock.tick, wild = !g.penned;
    if (g.bad) { const snake = isSnake(g.species); return withTiles({ img: icons[g.species], title: snake ? `Huevo de ${SPECIES[g.species].name.toLowerCase()}` : wild ? 'Huevo de gallina salvaje' : 'Huevo del gallinero', act: g.bad === 'broken' ? 'Roto: no va a nacer' : g.bad === 'dud' ? 'Sin cría adentro: no va a nacer' : 'Podrido: no va a nacer', body: `<p>${g.bad === 'broken' ? 'La gallina lo pisó al acomodarse en el nido' : g.chill ? snake ? 'Pasó frío: la cría no llegó a formarse' : 'Pasó mucho rato sin la madre encima: se enfrió y se pudrió' : whyBad({ why: g.bad })}. No todos los huevos de un nido llegan a nacer.</p>` }, []); }
    if (isSnake(g.species)) {
      const sp = SPECIES[g.species], when = left < TICKS_PER_DAY ? 'menos de un día' : `unos ${Math.round(left / TICKS_PER_DAY)} días`;
      return withTiles({ img: icons[g.species], title: `Huevo de ${sp.name.toLowerCase()}`, act: !g.fertile ? 'No va a nacer' : left < TICKS_PER_DAY / 2 ? '¡Se está rompiendo: ya sale la serpiente!' : `Tiene una serpiente adentro: nace en ${when}`,
        body: '<p>Es alargado y de cáscara blanda. La madre lo dejó en un lugar tibio y escondido, y se fue: la cría nace sola y sabe cazar desde el primer día.</p>' },
        g.fertile ? [res('life', 'Empollado', (clock.tick - g.laidAt) / Math.max(1, g.hatchAt - g.laidAt), '#f2c94c', null, 'cuánto creció la cría. Al llegar a 100% nace.')] : []);
    }
    if (g.pip <= clock.tick) return withTiles({ img: icons.chicken, title: wild ? 'Huevo de gallina salvaje' : 'Huevo del gallinero', act: 'Se mueve: el pollito lo rompe desde adentro', body: '<p>Tiene un pinchito en la punta del pico. Con eso da la vuelta al huevo, hasta que salta la tapa.</p>' });
    const act = g.fertile ? (left < TICKS_PER_DAY / 2 ? '¡Se está rompiendo: ya sale el pollito!' : `Tiene pollito adentro: nace en ${left < TICKS_PER_DAY ? 'menos de un día' : `unos ${Math.round(left / TICKS_PER_DAY)} días`}`) : 'Sin pollito: es para comer';
    return withTiles({ img: icons.chicken, title: wild ? 'Huevo de gallina salvaje' : 'Huevo del gallinero', act,
      body: `<p>${wild ? 'Lo puso una gallina suelta en un nido de paja escondido en el pasto. Los zorros y las serpientes se los comen.' : 'Lo puso una gallina del corral. Los aldeanos juntan los huevos para comer; si tiene pollito, lo dejan empollar.'}</p>` },
      g.fertile ? [res('life', 'Empollado', (clock.tick - g.laidAt) / Math.max(1, g.hatchAt - g.laidAt), '#f2c94c', null, 'cuánto creció el pollito. Al llegar a 100% nace.')] : []);
  }
  if (t.k === 'burrow') {
    if (!grid.burrows?.includes(o)) return null;
    const c = burrowCard(world, grid, o, clock.tick, e => displayName(world, e));
    return { img: icons[o.sp ?? 'rabbit'], ...denParts(c, burrowFolk(world, o, clock.tick), DIGGER[o.sp ?? 'rabbit']) };
  }
  if (t.k === 'anthill') return !grid.anthills?.includes(o) ? null : withTiles({ img: isTermite(grid, o) ? termitePic(o) : pic('anthill'), title: o.name, act: moundLine(o), body: isTermite(grid, o) ? '<p>Una torre de barro amasado con saliva: las termitas viven abajo, a la sombra, y por las bocas de arriba sale el aire caliente. Salen de noche o con el fresco a cortar pasto seco, y entre todas arreglan la torre. Alrededor la tierra es más rica y el pasto crece el doble de rápido.</p>' : '<p>Las obreras hacen filas hasta la comida (cadáveres, bayas, néctar, semillas) y la llevan al nido. Si lo pisan, pican. Una vez por año, si están fuertes, sale una reina alada a fundar otro hormiguero.</p>' }, [res('bug', isTermite(grid, o) ? 'Termitas' : 'Hormigas', o.ants / ANTS_MAX, '#c0703a', Math.round(o.ants), `cuántas viven en ${isTermite(grid, o) ? 'la torre' : 'el hormiguero'}, las de adentro y las que salieron.`), res('food', 'Comida', o.food / 30, '#f2c94c', Math.round(o.food), 'lo que juntaron y guardan adentro.')], [livesSec(isTermite(grid, o) ? termiteFolk(o) : antFolk(o, clock.tick), isTermite(grid, o) ? ['termita', 'termitas'] : ['hormiga', 'hormigas'])]);
  if (t.k === 'osera') {
    if (!grid.bearDens?.includes(o)) return null;
    const c = bearDenCard(world, grid, o, clock.tick, e => displayName(world, e));
    return { img: icons.bear, ...denParts(c, bearFolk(world, grid, o), ['oso', 'osos']) };
  }
  if (t.k === 'puente') {
    if (!grid.bridges?.includes(o)) return null;
    const v = villageById(village, o.v), n = spansOf(o).filter(([x, y]) => grid.built[y * grid.w + x] === BUILD.BRIDGE).length, whole = n >= o.n;
    return placeOf(null, { folk: null, img: townIcon(o.race ? `${o.race}Bridge` : 'bridge'), title: o.race ? BRIDGE[o.race].name : 'Puente', act: whole ? (v ? `Lo hizo la gente de ${factionOf(v).name}` : 'Se puede cruzar') : o.done != null ? 'Se rompió un tramo: falta arreglarlo' : 'En obra: lo hacen de a un tramo',
      body: `${o.race ? `<p>${BRIDGE_NOTE[o.race]}</p>` : ''}${!o.why ? '' : o.why === 'far' ? '<p>Lo pusieron acá porque del otro lado hay tierra a la que no llegaban.</p>' : '<p>Lo pusieron acá para no dar toda la vuelta al agua.</p>'}<p>Se cruza caminando, sin nadar. También lo usan los animales. Los peces pasan por abajo; los barcos no.</p>`,
    tiles: [res('build', 'Tramos', n / o.n, '#f2c94c', `${n} de ${o.n}`, !o.race ? 'los que ya están clavados. Cada uno lleva 2 de madera.' : BRIDGE[o.race].item ? `los que ya están puestos. Cada uno lleva ${BRIDGE[o.race].n} de ${ITEM_NAMES[BRIDGE[o.race].item]}.` : 'los que ya están hechos.'), res('human', 'Cruces', null, '#8fd45f', o.folk ?? 0, 'cuántas veces lo cruzó la gente.'), res('pals', 'Animales', null, '#c89a5a', o.wild ?? 0, 'cuántas veces lo cruzó un animal.')] });
  }
  if (t.k === 'wreck') {
    if (!grid.wrecks?.includes(o)) return null;
    const big = o.k === 'madre', d = Math.floor((clock.tick - o.at) / TICKS_PER_DAY), left = Math.max(1, Math.ceil(WRECK_DAYS[o.k] * (1 - wreckAge(o, clock.tick))));
    return { img: wreckImg(o), title: big ? 'Restos de la nave nodriza' : 'Restos de un platillo', act: d < 1 ? 'Cayó hoy' : d === 1 ? 'Cayó hace un día' : `Cayó hace ${d} días`,
      body: `<p>${big ? 'El casco se partió al chocar y quedó clavado en la tierra.' : 'Quedó clavado de punta en la tierra.'} Es un metal que nadie conoce.</p><p>${left === 1 ? 'Se está deshaciendo: mañana ya no queda nada.' : `Se va hundiendo y oxidando: en ${left} días no queda nada.`}</p>` };
  }
  if (t.k === 'batea') {
    const q = troughAt(grid, o.i); if (!q) return null;
    const wet = q.k === 'water', f = q.v / TROUGH_CAP[q.k], grain = q.v > 0 && q.w / q.v > 0.5, P = grid.pens?.[grid.pen?.[q.i] ?? -1], v = villageById(village, (grid.maker?.[q.i] || 1) - 1), own = grid.maker?.[q.i] && v;
    const at = e => world.get(e, 'Brain')?.job?.tr === q.i, folk = [...world.query('Person', 'Brain')].filter(at), eats = [...world.query('Livestock', 'Brain')].filter(at).length;
    return placeOf(null, { img: troughPic(wet ? 22 : 23, stepOf(q), grain).toDataURL(), title: wet ? 'Bebedero' : 'Comedero',
      act: folk.length ? `${nameOf(world, folk[0])} lo está llenando` : f < 0.03 ? (P?.cows ? 'Vacío: hay que llenarlo' : 'Vacío') : eats ? `${wet ? 'Toman' : 'Comen'} ${eats} ${eats === 1 ? 'animal' : 'animales'}`.replace(/^(Tom|Com)[ae]n 1 /, (_, a) => `${a}${wet ? 'a' : 'e'} 1 `) : own ? `De la gente de ${factionOf(v).name}` : 'No es de nadie',
      tiles: [res(wet ? 'drop' : 'food', wet ? 'Agua' : grain ? 'Trigo' : 'Pasto', f, wet ? '#5fb4e8' : grain ? '#e0b84a' : '#7ab84a', null, wet ? 'la que le queda. La gente la trae a baldes y la lluvia también suma.' : 'lo que le queda. La gente corta pasto afuera y lo trae; si sobra trigo, también.'), P ? res('pals', 'Animales', null, '#c89a5a', P.cows, 'los que viven en este corral.') : null].filter(Boolean), folk: [['Lo llena', folk]],
      body: !P ? '<p>Está fuera de un corral: nadie lo va a llenar. Ponelo adentro de una cerca con puerta.</p>' : wet ? '<p>De acá toman los animales del corral. La gente trae el agua a baldes.</p>' : '<p>De acá comen los animales del corral. La gente trae el pasto o el trigo.</p>' });
  }
  if (t.k === 'mina') {
    if (!grid.coalMines?.includes(o)) return null;
    const v = villageById(village, o.v), c = mineCard(world, grid, o, v ? factionOf(v).name : '', e => nameOf(world, e));
    const log = (o.log ?? []).map(l => `${dayText(l.t / TICKS_PER_DAY + 1)}: ${l.txt}`);
    return placeOf(null, { folk: [['Adentro', minersOf(world, o).filter(e => world.get(e, 'Brain').inside)], ['Trabaja acá', minersOf(world, o), false]], img: minePic(o), title: c.title, act: c.act, tiles: c.bars.map(([l, q, color, num]) => l === 'Obra' ? res('build', l, q, color, null, 'cuánto llevan abierto de la entrada.') : res('stone', l, q, color, num, 'el que queda en la veta. Lo que se saca no vuelve.')), secs: [sec('historia', 'Historia', log[0], log.map(t => row('scroll', t)).join(''))], body: c.body });
  }
  if (t.k === 'cave') {
    const bear = caveBears(world, grid, t.i, clock.tick), F = caveFolk(world, grid, t.i), bats = caveBats(grid, t.i), hut = peopleIn(world, t.i), home = hut != null ? world.get(hut, 'Structure') : null, art = o.art ?? [], many = `${bats} ${bats === 1 ? 'murciélago' : 'murciélagos'}`;
    return { img: cavePic(grid, t.i, clock.tick), tiles: [res('bat', 'Murciélagos', null, '#b49ad8', bats, 'los que viven colgados del techo.'), F.bears ? res('pals', F.bears === 1 ? 'Oso' : 'Osos', null, '#c89a5a', F.bears, 'los que eligieron esta cueva para dormir y criar.') : null, bear.bed != null ? res('bed', 'Cama', bear.bed, '#d8b860', null, 'el pasto y las hojas que juntó el oso para dormir.') : null], secs: [home ? sec('gente', 'Su gente', home.owners.map(q => nameOf(world, q)).join(', ') || 'Todavía nadie', home.owners.length ? `<div class="gen">${home.owners.map(q => kin(q)).join('')}</div>` : row('home', 'Todavía no vive nadie')) : null, art.length ? sec('marcas', 'En la pared', artSum(art), art.map(a => row('scroll', markText(a), `${a.by}:`)).join('')) : null, livesSec(F, ['animal', 'animales']), ...denSecs(bear.body)], title: o.name, act: [home?.owners.length ? 'Casa de neandertales' : '', bear.act, bats ? `${bear.act ? '' : bats === 1 ? 'Vive ' : 'Viven '}${many}` : ''].filter(Boolean).join(' · ') || 'Vacía',
      body: `<p>Una cueva honda en la roca. ${!bats ? 'Todavía no se instaló ningún murciélago.' : 'De día sus murciélagos duermen colgados del techo; al anochecer salen a cazar moscas, mariposas, grillos y saltamontes, y vuelven antes del alba.'}</p>` };
  }
  if (t.k === 'ore') return oreCard(t.i);
  if (t.k === 'mojon') return markCard(t);
  if (t.k === 'sierra') return sierraCard(t.i);
  if (t.k === 'farm') return farmCard(t.i);
  if (t.k === 'tree') return treeCard(t.i);
  if (t.k === 'herb') return herbCard(t.i);
  if (t.k === 'torn') return lyingCard(t.i);
  if (t.k === 'lily') {
    const l = lilyInfo(grid, o, clock.tick), many = (n, a, b) => `${n} ${n === 1 ? a : b}`; if (!l.leaves) return null;
    return { img: lilyPic(), tiles: [res('plant', 'Hojas', null, '#8fd45f', l.leaves, 'las que flotan ahora.'), res('flower', 'Flores', null, '#f0a8c8', l.flowers, 'se abren de día y se cierran de noche.')], title: 'Nenúfares', act: `${many(l.leaves, 'hoja', 'hojas')}${l.flowers ? ` · ${many(l.flowers, 'flor', 'flores')}${l.open ? '' : ' (cerradas hasta la mañana)'}` : l.faded ? ' · se le secan con el frío' : ''}${l.frogs ? ` · ${many(l.frogs, 'rana posada', 'ranas posadas')}` : ''}`,
      body: `<p>Tiene la raíz en el barro del fondo, donde el agua es baja, y las hojas flotan. Las ranas se suben a descansar, a cantar y a cazar lo que vuela sobre el agua.</p><p>Crece todo el año. Los patos llevan las semillas de un lago a otro.</p>` };
  }
  if (t.k === 'bush') { const n = Math.floor(grid.berries[t.i] ?? 0); return withTiles({ img: bushPic(grid, t.i), title: 'Arbusto de bayas', act: tornState(grid, t.i) ? (tornState(grid, t.i) === 'mend' ? 'Rebrotando de la raíz' : SNAPPED[tornBy(grid, t.i)]) : n ? `${n} ${n === 1 ? 'racimo maduro' : 'racimos maduros'}` : 'Sin bayas ahora: vuelven a madurar', body: '<p>Las bayas las comen los aldeanos, los monos, los osos, los zorros, los elefantes, los ciervos, los alces, los jabalíes, los animales de granja, los conejos, los ratones, las tortugas de tierra, las hormigas y, con hambre, hasta los lobos. Maduran de a poco. Las hojas las ramonean las cabras, los ciervos, las vacas, las ovejas y los conejos.</p>' }, [res('fruit', 'Bayas', (grid.berries[t.i] ?? 0) / BERRY_MAX, '#d8485a', n, `los racimos maduros. Lleno tiene ${BERRY_MAX}.`)]); }
  if (t.k === 'nave') {
    const I = shipInfo(world, grid, o); if (!I) return null;
    const m = I.m, who = q => (q.e != null ? displayName(world, q.e) : touchedName(q)), L = I.log, names = Object.entries(L.seen).sort((a, b) => b[1] - a[1]);
    return { img: shipImg(o), title: I.big ? 'Nave nodriza' : `Platillo ${o.n}`, act: I.does,
      tiles: [res('hp', 'Casco', I.hp, I.hp > 0.6 ? '#8fd45f' : I.hp > 0.3 ? '#f2c94c' : '#e8785a', null, 'cuánto aguanta todavía. Si llega a cero, se cae.'), res('pals', 'Adentro', null, '#8fd0ee', I.aboard.length, 'a cuántos tiene en este momento.'), res('watch', 'Conoce', null, '#f2c94c', names.reduce((n, q) => n + q[1], 0), 'a cuántos estudió desde que viene a este mundo.')],
      secs: [sec('piensa', 'Qué piensa', `«${I.say}»`, `<p class="say">«${I.say}»</p>`),
        sec('adentro', 'A quién tiene', I.aboard.length ? I.aboard.map(who).join(', ') : 'A nadie por ahora', I.aboard.map(q => row('self', who(q))).join('') || row('info', 'A nadie por ahora')),
        sec('caracter', I.big ? 'Cómo es quien la maneja' : 'Cómo es su piloto', m.careful < 0.4 ? 'No le importa que lo vean' : 'Prefiere que no haya testigos', pole('Miedoso', 'Valiente', m.bold, '#e8a45a') + pole('Apurado', 'Curioso', m.curious, '#8fd45f') + pole('Distraído', 'Cuidadoso', m.careful, '#7ac0d0')),
        sec('historia', 'Historia', L.visits === 1 ? 'Es la primera vez que viene' : `Vino ${L.visits} veces`, names.length ? names.slice(0, 8).map(([k, n]) => row('scroll', `${cap(SPECIES_NAMES.find(q => q[0] === k)?.[1] ?? 'animal')}: ${n}`)).join('') : row('scroll', 'Todavía no estudió a nadie'))],
      body: '<p>Baja solo cuando la llamás. Busca a los que andan solos, los sube por la luz, los estudia un rato y se los queda. Cuando se va, no vuelven más.</p><p>Son los mismos cuatro pilotos, y se acuerdan de lo que ya vieron. Los rayos, las bombas, los meteoritos y las flechas de la gente le rompen el casco. Si le pega fuerte un rayo o una bomba, suelta a los que tiene, y si se rompe del todo, se cae. Los aliens que iban adentro saltan antes del choque y se quedan a vivir en la isla.</p>' };
  }
  if (t.k === 'volcano') {
    const st = { dormant: 'Dormido', rumbling: 'Retumba: se viene una erupción', erupting: '¡En erupción!' }[o.state] ?? '';
    return { img: pic('volcano') ?? landIcon('volcano'), tiles: [res('fire', 'Erupciones', null, '#f2803a', o.eruptions ?? 0, 'las que hizo desde que está en el mundo.')], title: o.name, act: st,
      body: '<p>Cuando retumba y echa más humo, se viene una erupción: la lava baja por la ladera, quema lo que toca y se enfría en roca volcánica. La ceniza deja la tierra fértil.</p>' };
  }
  return null;
}
const center = () => [stage.clientWidth / 2, stage.clientHeight / 2];
// Acercar la cámara a una aldea. Cada toque pasa a la siguiente, de cualquier reino, y después de la última vuelve a la primera.
let lastTown = null;                                              // la aldea misma y no su número: si murió o se abrió otro mundo, no está en la lista y se empieza de nuevo
function focusVillage(to = null, quiet = false) {                   // to: a esa, sin pasar a la siguiente (fichas de los reinos y de los pueblos); quiet: sin decir cuál es
  const towns = allVillages(village).filter(v => v.center);
  if (!towns.length) { toast('Todavía no hay ninguna aldea: soltá aldeanos desde Vida y van a fundar la primera', 3500); return; }
  const i = to ? Math.max(0, towns.indexOf(to)) : (towns.indexOf(lastTown) + 1) % towns.length, town = lastTown = towns[i];
  fitView(); const [cx, cy] = town.center, z = cam.z * 5;
  cam.z = z; cam.x = stage.clientWidth / 2 - (cx + 0.5) * TILE * z; cam.y = stage.clientHeight / 2 - (cy + 0.5) * TILE * z;
  if (towns.length > 1 && !quiet) toast(`${factionOf(town).name} · aldea ${i + 1} de ${towns.length}`);
}
$('panel').addEventListener('pointerdown', ev => {                 // elegir a un pariente desde el árbol familiar
  if (ev.target.closest('[data-close]')) { selected = null; thing = null; showPanel(); return; }
  if (ev.target.closest('[data-rename]')) { naming ??= toName(); return; }   // la ficha se queda quieta hasta que suelte: el toque cuenta al soltar
  if (naming?.input?.contains(ev.target)) return;
  if (ev.target.closest('[data-chase]')) { if (chase.who === mover()) unfollow(); else follow(); return; }
  const idea = ev.target.closest('[data-whisper]')?.dataset.whisper;     // la idea que le susurra (world/whisper.js)
  if (idea) {
    const o = chosenOne(), f = chosenFighter(); if (f) { if (idea === 'no') order = null; else if (idea === 'go' || idea === 'hit') order = { f, k: idea }; else { command(f, idea); return; } } else if (idea === 'no') calling = null; else if (o && idea === 'go') calling = o; else if (o) sayTo(o, idea);
    showPanel(); return;
  }
  const go = ev.target.closest('[data-step]'); if (go) { turned = true; stepTo(+go.dataset.step); return; }
  if (cardTap(ev.target)) { turned = true; showPanel(); return; }   // al soltar no cuenta: abajo del dedo ya hay otra cosa
  const b = ev.target.closest('[data-id]');
  if (b && world.has(+b.dataset.id, 'Position')) { turned = true; selected = +b.dataset.id; forgetTip(); showPanel(); chosen(); }
  const q = ev.target.closest('[data-being]'), id = +q?.dataset.being;   // una criatura chica de un nido
  if (q) { const c = grid.critters.find(o => o.e === id && !o.gone), g = !c && grid.bugs.find(o => o.e === id && !o.gone); if (c || g) { selected = null; thing = { k: c ? 'critter' : 'bug', o: c || g }; forgetTip(); showPanel(); chosen(); } }
});
$('panel').addEventListener('click', ev => { if (ev.target.closest('[data-rename]')) startNaming(); });
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { if (naming && !naming.input) setTimeout(() => { if (naming && !naming.input) naming = null; }, 60); });
document.querySelectorAll('.glass, .toolbar, .side, .place, .summon').forEach(el => el.addEventListener('pointerdown', e => e.stopPropagation()));   // los paneles no pintan el mapa

// Atajos de teclado: espacio pausa, 1-3 velocidades, F ver todo, G seguir al elegido, V ir a la aldea siguiente, Esc deseleccionar.
window.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); saveGame(); return; }
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
  const pick = s => tools.setSpeed(s);
  if (e.code === 'Space') { e.preventDefault(); tools.togglePause(); }
  else if (e.key === '1') pick(1); else if (e.key === '2') pick(3); else if (e.key === '3') pick(10);
  else if (e.key === 'f' || e.key === 'F') fitView();
  else if ((e.key === 'g' || e.key === 'G') && !e.ctrlKey && !e.metaKey) toggleChase();
  else if (e.key === 'v' || e.key === 'V') focusVillage();
  else if (e.key === 'h' || e.key === 'H') toggleMinimal();
  else if (e.key === 'o' || e.key === 'O') toggleScent();
  else if ((e.key === 't' || e.key === 'T') && !e.ctrlKey && !e.metaKey) toggleHeat();
  else if (e.key === 'p' || e.key === 'P') togglePlans();
  else if ((e.key === 'c' || e.key === 'C') && !e.ctrlKey && !e.metaKey) toggleSigns();
  else if ((e.key === 'n' || e.key === 'N') && !e.ctrlKey && !e.metaKey) toggleNames();
  else if ((e.key === 'x' || e.key === 'X') && !e.ctrlKey && !e.metaKey) toggleThrough();
  else if ((e.key === 'r' || e.key === 'R') && !e.ctrlKey && !e.metaKey) toggleRealms();
  else if ((e.key === 'b' || e.key === 'B') && !e.ctrlKey && !e.metaKey) toggleKin();
  else if ((e.key === 'j' || e.key === 'J') && !e.ctrlKey && !e.metaKey) toggleAnnals();
  else if ((e.key === 'k' || e.key === 'K') && !e.ctrlKey && !e.metaKey) toggleBorders();
  else if (e.key === 'l' || e.key === 'L') toggleShaders();
  else if (e.key === 'm' || e.key === 'M') { setSetting('mute', !settings.mute); sound.volumes(); toast(settings.mute ? 'Sonido apagado (M)' : 'Sonido prendido'); }
  else if (e.key === '+' || e.key === '=') cam.zoomAt(1.25, stage.clientWidth / 2, stage.clientHeight / 2);
  else if (e.key === '-') cam.zoomAt(1 / 1.25, stage.clientWidth / 2, stage.clientHeight / 2);
  else if (e.key === 'Escape') {                                    // de a un paso: suelta la herramienta, cierra lo abierto y recién después la ficha
    if (tool.id !== 'move') tools.pick('move');
    else if (tools.isOpen) tools.close();
    else if (annals.recapOpen) annals.closeRecap();
    else if (annals.isOpen || kinTree.isOpen) closeSides();
    else if (selected != null || thing) { selected = null; thing = null; showPanel(); }
    else if (chase.who != null) unfollow();
    else openPause();
  }
});
// WASD o flechas: mover el mapa mientras la tecla está apretada (por código de tecla, para que ande en cualquier teclado).
const PAN = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [1, 0], ArrowLeft: [1, 0], KeyD: [-1, 0], ArrowRight: [-1, 0] };
const panKeys = new Set();
let panAt = 0;
function panStep(t) {
  if (!panKeys.size) { panAt = 0; return; }
  const d = panAt ? Math.min(50, t - panAt) * 0.9 : 15; panAt = t;
  let x = 0, y = 0; for (const k of panKeys) { x += PAN[k][0]; y += PAN[k][1]; }
  cam.pan(Math.sign(x) * d, Math.sign(y) * d);
  requestAnimationFrame(panStep);
}
window.addEventListener('keydown', e => {
  if (!PAN[e.code] || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
  e.preventDefault();
  unfollow();
  if (!panKeys.size) requestAnimationFrame(panStep);
  panKeys.add(e.code);
});
window.addEventListener('keyup', e => panKeys.delete(e.code));
window.addEventListener('blur', () => panKeys.clear());

// ---- controles ----
// Iconos de las criaturas a partir de sus propios sprites.
// Iconos de las criaturas con su arte de cerca (32x24 o 32x32), recortado al dibujo y centrado en un cuadrado.
function icon(sp, sex, look, young = false, q = 0.37, mark = null) {   // mark.rot === 1: un zombie, con sus daños
  const draw = zoom => { const src = sp === 'human' ? humanFrame(look, sex, { young }) : beastFrame(sp, { sex, color: look.color, young, q, zoom, zed: mark?.rot === 1, pose: isSnake(sp) ? 'pose' : 'stand', shrink: (young ? 0.65 : sex === 'F' ? SPECIES[sp].fem ?? 1 : 1) * (SPECIES[sp].heft ?? SPECIES[sp].scale ?? 1) }); return mark ? marked(src, mark, {}, q) : src; };
  return fitIcon(draw(1), 20, sp === 'human' || isSnake(sp) ? null : sp === 'otter' ? () => draw(3) : draw);                                            // misma escala y encuadre que el resto de los íconos
}
const icons = { cow: icon('cow', 'F', { color: '#c98b5a' }), wolf: icon('wolf', 'M', { color: '#8d9299' }),
  elf: icon('human', 'F', { color: '#5f8a4a', hair: '#e2c878', skin: '#f0d3b8', race: 'elf' }), orc: icon('human', 'M', { color: '#8a4636', hair: '#2e2620', skin: '#8a9a5e', race: 'orc' }), human: icon('human', 'M', { color: '#c0504d', hair: '#5a3a22', skin: '#d9a47a' }), alien: icon('human', 'M', { color: '#5a6ab0', skin: '#8fcf9c', race: 'alien', lamp: '#7ff0e0' }), dwarf: icon('human', 'M', { color: '#a8483a', hair: '#b8562a', skin: '#d99a78', race: 'dwarf' }),
  sheep: icon('sheep', 'F', { color: '#eeeae0' }), chicken: icon('chicken', 'F', { color: '#c8783a' }),
  rabbit: icon('rabbit', 'F', { color: '#b59a7a' }), fox: icon('fox', 'M', { color: '#d9772b' }), bear: icon('bear', 'M', { color: '#6b4a2e' }),
  deer: icon('deer', 'M', { color: '#a8703f' }), moose: icon('moose', 'M', { color: '#5a4030' }), unicorn: icon('unicorn', 'M', { color: '#eef0f4' }), lion: icon('lion', 'M', { color: '#cfa05c' }), gorilla: icon('gorilla', 'M', { color: '#4a4446' }), coloso: icon('coloso', 'M', { color: '#4a4446' }), atomo: icon('atomo', 'M', { color: '#8d6f4a' }), sobek: icon('sobek', 'M', { color: '#66704a' }), aracne: icon('aracne', 'F', { color: '#8a5232' }), lobizon: icon('lobizon', 'M', { color: '#6b7078' }), socavon: icon('socavon', 'M', { color: '#c98a68' }), encono: icon('encono', 'M', { color: '#8a9a5e' }), raigon: icon('raigon', 'M', { color: '#e2b48c' }), amasijo: icon('amasijo', 'M', { color: '#a797da' }), engendro: icon('engendro', 'M', { color: '#d9a47a' }), bigfoot: icon('bigfoot', 'M', { color: '#6e4a34' }), goat: icon('goat', 'F', { color: '#e8e2d6' }), boar: icon('boar', 'M', { color: '#5a4434' }), pig: icon('pig', 'F', { color: '#f0b4a4' }), cerdoli: icon('cerdoli', 'M', { color: '#7a5d4c' }), elephant: icon('elephant', 'M', { color: '#8b8683' }), meerkat: icon('meerkat', 'F', { color: '#b89a6e' }), dog: icon('dog', 'M', { color: '#c08a52' }), cat: icon('cat', 'F', { color: '#d98f45' }), ratel: icon('ratel', 'M', { color: '#2a2422' }), otter: icon('otter', 'F', { color: '#6b4a34' }), aardvark: icon('aardvark', 'F', { color: '#b39a84' }),
  mouse: icon('mouse', 'M', { color: '#8a7460' }), snake: icon('snake', 'F', { color: '#6f7a45' }), viper: icon('viper', 'F', { color: '#c9a468' }), cobra: icon('cobra', 'F', { color: '#8a6a34' }), boa: icon('boa', 'F', { color: '#b08a5c' }) };
const tools = buildPanel($('toolbar'), {
  icons, onPick: t => {
    clearAim(); tool = t;
    if (t.cat === 'terrain' && sized(t) && nextBrush != null) brushSizes.set(t.id, nextBrush);
    nextBrush = null;
    brushSize = brushSizes.get(t.id) ?? 1;
    release(); handCursor(); newGhost();
  },
  lockOf: id => { const t = TOOLS.find(q => q.id === id); if (t?.cat !== 'build') return null; const mine = townToBuild(false, t.folk ?? null); return t.folk ? (mine ? null : FIRST_OF[t.folk]) : !mine ? (instant() && (t.erase || (t.build && !bigKind(t.build))) ? null : 'tu primer aldeano') : isUnlocked(mine, id) ? null : TECH[id].need; },   // sin pueblo, en Modo Dios, solo lo que no es de nadie: cercas, muros y caminos
  towns: again => { const v = village && townToBuild(again); return { now: v ? v.id ?? 0 : null, list: buildTowns().map(t => ({ id: t.id ?? 0, name: factionOf(t).name, color: factionOf(t).color })) }; },
  onTown: id => { buildFor[tool.folk ?? ''] = { id, picked: true }; }, instant: () => instant(), sizeOf: sizeText, aims: placed,
  onLocked: (t, need) => toast(`${t.label}: se desbloquea con ${need}`), brushValue: () => nextBrush ?? brushSize,
  onBrush: v => {
    if (sized(tool)) { brushSizes.set(tool.id, v); brushSize = v; }
    else nextBrush = v;
    topKey = '';
  },
  speeds: PACES, speed: clock.speed, onSpeed: s => { const was = clock.speed; clock.speed = s; pace.reset(); if (playing) annals.speed(was, s, stopFor); }, speedEl: $('speed'), infoEl: $('info'), sideEl: $('side'), onAbout: html => { $('info').innerHTML = html; flashInfo(); }, onOpen: () => { if (PHONE.matches) closeSides(); },
  // Los de cat 'civ' salen en Civilizaciones; los demás, en Ver.
  viewButtons: [{ id: 'fit', label: 'Ver todo', icon: 'fit', tip: 'Aleja la cámara hasta ver el mundo entero (F)', onClick: () => fitView() },
    { id: 'follow', label: 'Seguir de cerca', icon: 'follow', tip: 'Prendido, la cámara va sola con el animal o la persona que toques. Tocar en otro lado no lo suelta; arrastrar el mapa, sí. Para seguir a uno solo, usá el botón de su ficha (G)', on: () => settings.follow, onClick: () => toggleFollow() },
    { id: 'annals', label: 'Historial', on: () => annals.isOpen, icon: 'annals', tip: 'Lo que pasó en el mundo, con su año y su día (J)', onClick: () => toggleAnnals() },
    { id: 'smell', label: 'Olores', icon: 'nose', tip: 'Muestra los olores como una bruma que el viento corre: rojo cazadores, verde los que comen plantas, azul la gente, violeta carroña, ámbar marcas de territorio, amarillo nidos y hormigueros, rosa hembras en celo, gris humo (O)', on: () => showScent, onClick: () => toggleScent() },
    { id: 'heat', label: 'Calor', icon: 'heat', tip: 'Pinta el mapa por temperatura, de azul (helado) a rojo (mucho calor). Es la misma que sienten los animales, y cambia con la hora, la lluvia y la sombra (T)', on: () => showHeat, onClick: () => toggleHeat() },
    { id: 'signs', label: 'Carteles', icon: 'signs', tip: 'Muestra o esconde todo lo que se dibuja alrededor del animal elegido: los carteles de lo que recuerda, y hasta dónde ve, oye y huele. Su ficha sigue igual (C)', on: () => settings.signs, onClick: () => toggleSigns() },
    { id: 'names', label: 'Nombres', icon: 'names', tip: 'Muestra o esconde los nombres que pusiste, arriba de cada uno: los de una pelea y los de los aldeanos a los que les cambiaste el nombre con el lápiz de su ficha (N)', on: () => settings.names, onClick: () => toggleNames() },
    { id: 'through', label: 'Transparencia', icon: 'through', tip: 'Prendida, los árboles, las matas, los cactus, las rocas y los minerales se ponen medio transparentes cuando alguien pasa por detrás. Apagada, quedan siempre enteros y lo tapan (X)', on: () => settings.seeThrough, onClick: () => toggleThrough() },
    { id: 'shaders', label: 'Shaders', icon: 'shine', tip: 'Prende o apaga los shaders: sol y sombras, agua que brilla, bruma y noche con luces (L)', on: () => shadersOn, onClick: () => toggleShaders() },
    { id: 'min', label: 'Sin menús', icon: 'minimal', tip: 'Esconde toda la interfaz (H)', onClick: () => toggleMinimal() },
    { id: 'home', label: 'Pueblos', cat: 'civ', icon: 'home', tip: 'Todos los pueblos: su gente, su comida y lo que les falta. Tocá uno para ir a verlo; con el lápiz le cambiás el nombre. Con la tecla V la cámara va pasando de uno a otro', on: () => thing?.k === 'towns' || thing?.k === 'town', onClick: () => toggleTowns() },
    { id: 'jobs', label: 'Oficios', cat: 'civ', icon: 'jobs', tip: 'Quién trabaja de qué en cada pueblo, y qué está haciendo ahora', on: () => thing?.k === 'jobs', onClick: () => toggleJobs() },
    { id: 'asks', label: 'Pedidos', cat: 'civ', icon: 'asks', tip: 'Pedile algo a un pueblo: que junten comida, que siembren, que levanten casas. Cada uno decide si cumple', on: () => thing?.k === 'asks', onClick: () => toggleAsks() },
    ...Object.entries(TOPICS).map(([t, label]) => ({ id: t, label, cat: 'civ', icon: t, on: () => thing?.k === 'topic' && thing.t === t, onClick: () => toggleTopic(t), tip: { gov: 'Cómo se gobierna cada pueblo, por qué es así y qué haría falta para que cambie', econ: 'De quién son las cosas, si usan monedas, quién tiene tienda y por qué', faith: 'En qué cree cada uno, de dónde salieron sus dioses y qué piensan de vos', pray: 'Qué te piden cuando rezan, para responder o no, y qué fama tenés en cada pueblo', news: 'De qué se habla: quién lo vio, quién lo contó, quién no se enteró y quién miente', chief: 'Quién manda a los soldados, por qué lo eligieron y quién lo quiere' }[t] })),
    { id: 'realms', label: 'Reinos', cat: 'civ', icon: 'realms', tip: 'Cómo se lleva cada reino con los demás: guerras, aliados y tratos (R)', on: () => thing?.k === 'realm', onClick: () => toggleRealms() },
    { id: 'goods', label: 'Recursos', cat: 'civ', icon: 'goods', tip: 'Todo lo que tiene guardado cada reino: comida, madera, piedra, minerales, herramientas. Tocá una cosa para ver en qué pueblo está y quién la lleva', on: () => thing?.k === 'goods', onClick: () => toggleGoods() },
    { id: 'kin', label: 'Árbol genealógico', cat: 'civ', icon: 'kin', tip: 'Las familias de la isla: quién es hijo de quién, con quién hizo pareja, quién mandó y los que ya murieron (B)', on: () => kinTree.isOpen, onClick: () => toggleKin() },
    { id: 'borders', label: 'Fronteras', cat: 'civ', icon: 'borders', tip: 'Muestra o esconde las fronteras de los reinos. Es solo el dibujo: la tierra sigue siendo de cada uno (K)', on: () => settings.borders, onClick: () => toggleBorders() },
    { id: 'routes', label: 'Rutas', cat: 'civ', icon: 'routes', tip: 'Los caminos por donde comercian los pueblos, por tierra y por mar. Cuanto más anchos, más cambios hicieron; en gris, los que están en guerra. El saco marca a quien va de viaje', on: () => settings.routes, onClick: () => toggleRoutes() },
    { id: 'plans', label: 'Planos', cat: 'civ', icon: 'plans', tip: 'Muestra o esconde los planos: obras sin terminar y campos sin arar. Los aldeanos siguen construyendo igual (P)', on: () => settings.plans, onClick: () => togglePlans() }],
});
// Iconos pixel de los botones (en vez de emojis) y el candado de las fichas bloqueadas.
document.querySelectorAll('img[data-icon]').forEach(img => { img.src = iconURL(img.dataset.icon) ?? landIcon(img.dataset.icon); });
document.documentElement.style.setProperty('--lock', `url(${iconURL('lock')})`);
const annals = buildAnnals({                                    // el Historial y el resumen al salir de la velocidad rápida (ui/annals.js)
  annals: () => annalsOf(stats), tick: () => clock.tick, sample: () => popSample(clock.tick), species: SPECIES_NAMES.filter(([k]) => k !== 'human' && k !== 'hives' && k !== 'anthills' && k !== 'krill' && k !== 'swallow' && !SMALL.has(k)), animals: animalsIn, icon: faunaIcon,
  speed: () => clock.speed, setSpeed: s => tools.setSpeed(s), go: lookAt, onOption: v => { setSetting('onBig', v); applySetting('onBig'); },
  onOpen: () => { kinTree.close(); if (PHONE.matches) tools.close(); },
});
const kinTree = buildKinTree({                                  // el árbol genealógico (ui/kin-tree.js)
  data: () => kinOf(stats), img: kinFace, how: r => (r.c ? howText(r.c, !!r.f) : 'ya no está'), rank: r => RANK[r.r]?.[r.f ? 1 : 0] ?? '',
  was: (e, r) => r.x == null && !world.has(e, 'Leader'),             // los demás ya llevan la corona puesta en el retrato
  go: e => { if (!world.has(e, 'Position')) return; const p = world.get(e, 'Position'); selected = e; thing = null; forgetTip(); lookAt(Math.floor(p.x), Math.floor(p.y)); showPanel(); chosen(); },
  job: e => (world.has(e, 'Person') && world.has(e, 'Brain') ? tradeOf(world, e).name : ''),
  onOpen: () => { annals.close(); annals.closeRecap(); tools.close(); },
});
function toggleKin() {
  if (kinTree.isOpen) kinTree.close(); else kinTree.open(selected != null && world.has(selected, 'Person') && world.has(selected, 'Health') ? selected : null);
}
// Lleva la cámara a un lugar, cerca. En el celular el Historial tapa el mapa: se cierra.
function lookAt(x, y) {
  unfollow();
  if (PHONE.matches) { annals.close(); annals.closeRecap(); }
  const z = Math.max(cam.z, 2.5); cam.z = z; cam.x = stage.clientWidth / 2 - (x + 0.5) * TILE * z; cam.y = stage.clientHeight / 2 - (y + 0.5) * TILE * z;
}
function closeSides() { annals.close(); kinTree.close(); }
function toggleAnnals() { if (annals.isOpen) annals.close(); else annals.open(); }
document.querySelectorAll('[data-close]').forEach(b => { b.onclick = closeSides; });
$('worldBtn').onclick = () => openPause();

// ---- guardar y cargar ----
let toastTimer = 0;
let simming = false;                                                   // un aviso que sale de la simulación no aparece sobre un menú
function toast(text, ms = 2200) {
  if (simming && menu.isOpen) return;
  const t = $('toast'); t.textContent = text; t.hidden = false;
  t.style.top = document.body.classList.contains('duel') && !$('duel').hidden ? `${Math.round($('duel').getBoundingClientRect().bottom + 10)}px` : '';   // en una pelea, debajo de los bandos: con cuatro o más ocupan dos filas
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, ms);
}
// Lo que miden los avisos, para que lo que está abierto les haga lugar justo aunque ocupen tres renglones (--toasth y --feath, en index.html).
{
  const room = (id, name, gap) => new ResizeObserver(() => { const h = $(id).getBoundingClientRect().height; document.documentElement.style.setProperty(name, h ? `${Math.ceil(h + gap)}px` : '0px'); }).observe($(id));
  room('toast', '--toasth', 8); room('feat', '--feath', 14);
}
// ---- logros ----
// El mundo se mira cada 12 segundos de juego (y al soltar, levantar tierra o despertar un volcán). Los carteles salen de a uno.
const NOT_FREED = new Set(['hive', 'anthill']);                 // un panal o un hormiguero no es un ser
let featQueue = [], featLeft = 0;                                       // cuánto le queda al cartel, en milisegundos (contados de a cuadros: si el juego se traba, no se pierde)
const deedWorld = () => ({ world, grid, village, stats, tick: clock.tick });
function lookFeats() {
  if (!playing || grid.arena) return;                                    // el mundo de muestra del menú no gana nada
  const fresh = checkFeats({ grid, params, clock });
  if (!fresh.length) return;
  if (fresh.length > 3) featQueue.push({ a: fresh.reduce((m, a) => (a.tier > m.tier ? a : m)), many: fresh.length }); else for (const a of fresh) featQueue.push({ a });   // al abrir una partida ya crecida llegan juntos: un solo cartel
}
function showFeat(dt) {
  const el = $('feat');
  if (menu.isOpen) return;
  if (featLeft > 0) { featLeft -= Math.min(dt, 100); return; }
  if (!el.hidden) { el.hidden = true; featLeft = 350; return; }
  if (!featQueue.length) return;
  const { a, many } = featQueue.shift();
  el.innerHTML = `<img src="${medal(a)}" alt=""><span><small>${many ? 'Ya los tenías hechos' : 'Logro ganado'}</small><b>${many ? `${many} logros ganados` : a.name}</b><i>${many ? 'Con lo que pasó en este mundo' : a.text}</i></span>`;
  el.hidden = false; featLeft = 6000; sound.chime(a.tier > 1);
}
$('feat').onclick = () => { featLeft = 0; $('feat').hidden = true; openPause(); menu.feats(); };
setInterval(feats.flush, 5000);
const desk = window.escritorio, PLACE = desk ? 'la compu' : 'este navegador';   // desk: el programa de Windows (escritorio/)
const snapshot = () => { slices.finish(); return serialize({ params, map, grid, world, clock, stats, village }); };
let playing = false, wild = false;                                    // playing: hay una partida en curso (si no, el mundo del fondo del menú no se guarda)
// Lo que muestra la lista de mundos sin abrir la partida.
function worldInfo() {
  const c = document.createElement('canvas'); c.width = 160; c.height = 120;
  const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
  g.drawImage(groundCanvas(), 0, 0, 160, 120); if (waterBody()) g.drawImage(waterBody(), 0, 0, 160, 120); if (treeLayer) g.drawImage(treeLayer, 0, 0, 160, 120);
  const people = count('human');
  return { day: clock.day, people, animals: animalsIn(popSample(clock.tick)), thumb: c.toDataURL('image/jpeg', 0.8) };
}
async function saveGame(kind = 'manual', closing = false) {
  if (!playing || grid.arena) return false;
  endBalance(world, grid);                                             // no se guarda un mundo a medio pesar
  const label = dateText(clock.tick), ok = await worlds.save(kind, snapshot(), worldInfo(), closing);
  if (kind === 'manual') toast(ok ? `Partida guardada · ${label}` : `No se pudo guardar en ${PLACE}: usá Descargar una copia`, ok ? 2200 : 5000);
  return ok;
}
function loadGame(data, quiet = false) {
  try {
    const s = deserialize(data, World); slices.drop(); dropPaint(); forgetDeeds();
    Object.assign(params, { fauna: 1, lifeless: false, arena: null, id: null, name: '' }, s.params);
    params.id ??= worlds.newId(); params.name ||= worlds.nameFor(params.seed);
    map = s.map; classify(map, params.sea);
    grid = new Grid(map); s.applyGrid(grid); grid.lifeless = !!params.lifeless;
    world = s.world; givenNames([...ownNames(world), ...allVillages(s.village).map(v => factionOf(v).name)]); clock.tick = s.tick; stats = s.stats; stats.history = []; village = s.village;  selected = null; thing = null; chase.stop(); treesDrawn = -1;
    grid._cw = world;                                                         // para saber dónde están las casas: antes de la frontera, o al abrir quedan todas afuera de la zona
    if (village) { setRealms(village); freeStrangers(world, village, clock.tick); roundPens(world, grid, [village, ...(village.rivals ?? [])]); territorySystem(grid, village, clock.tick, true); paintFactions(world, village); }
    if (!grid.fish) initFish(grid);
    if (!grid.ore) initOres(grid);
    map.caves = grid.caves;                                            // para que el terreno pinte la roca alrededor
    if (!grid.caves) initCaves(grid);                                 // partidas de antes de las cuevas
    raiseHeights(grid, params.sea); syncGround(map, params.sea, grid);
    if (!grid.flower) initFlowers(grid);                              // y de antes de las flores y los panales
    if (!grid.hives) initHives(grid);
    for (const h of grid.hives) { h.taker = null; h.raider = null; h.angry = 0; }   // nadie quedó a mitad de una cosecha
    if (!grid.anthills) initAnthills(grid);
    for (const a of grid.anthills) { a.target = null; a.alarm = 0; a.retarget = 0; }
    tidyGround(grid, world);                                                  // piedras y hormigueros encimados de antes de la v238
    plantTrees(grid, false);                                                  // y árboles que crecían sobre la roca, de antes de la v266
    bareRock(grid);                                                           // ni flores ni pasto, de antes de la v272
    spaceBushes(grid);                                                        // ni matas de bayas encimadas con un árbol, de antes de la v307
    initHarvest(grid);                                                        // y de antes de los frutales y las matas útiles (v300)
    layCoal(grid);                                                            // vetas de carbón, en las partidas de antes de la v334
    spaceFlowers(grid, canFlower); sowSunflowers(grid);                                               // y flores encimadas con troncos, matas o entre sí, de antes de la v320
    for (const e of [...world.query('Carcass')]) if (world.get(e, 'Carcass').cause === 'pescado') world.destroy(e);   // peces ya guardados en el almacén que seguían flotando, de antes de la v357
    grid.astray = [...world.query('Person', 'Home', 'Position')].filter(e => { const t = world.get(e, 'Home').storage; return t != null && !world.has(t, 'Structure'); }); if (!grid.astray.length) grid.astray = null; else resettle();   // partidas de antes de la v729 con alguien curado que quedó sin pueblo
    rescueStranded(world, grid); offWalls(grid, world, (grid.critters ?? []).filter(onFoot));
    settleOld(world);                                                         // de antes de que cada uno tuviera su fuerza y su aguante
    rng = makeRng(params.seed * 7919 + clock.tick);
    if (!s.params?.gorilla) { gorillas(); params.gorilla = 1; }               // ni la selva gorilas, de antes de la v528
    if (!s.params?.lion) { lions(); params.lion = 1; }                        // la sabana todavía no tenía leones
    if (!s.params?.moose) snowChange();                                       // la nieve cambió de dueños, de antes de la v407
    countFolk();
    params.start = !village || village.godStart != null ? 'god' : village.auto === false ? 'zero' : 'village';
    openHistory(stats, world, grid, village, clock.tick); openLineage(stats, world, village, clock.tick);
    seenLog = village?.log?.at(-1) ?? null; buildFor = {}; tools.refresh(); tools.hideCats([]);
    showStats(); fitView(); showPanel();
    const moved = clearDens(world, grid, village ? [village, ...(village.rivals ?? [])] : []);   // campos, cercas y casas que tapaban una cueva
    clearRoofs(grid, world);
    noOverlap(grid, world, clock.tick);                                       // lo que había quedado encimado, de antes de la v324
    clearHoles(grid, rng);                                                    // y los huecos de loros y tucanes con otra copa encima, de antes de la v638
    if (village) territorySystem(grid, village, clock.tick, true);            // si algo se corrió de lugar, la frontera va con él
    firstStep();                                                              // una guardada apenas creada, de antes de la v647, todavía no lo dio
    if (!quiet) toast(`Partida cargada · ${dateText(clock.tick)}${moved ? '. Lo que estaba sobre cuevas, montaña o agua se movió a otro lugar' : ''}`);
    return true;
  } catch (err) { toast('No se pudo cargar: ' + err.message, 4000); return false; }
}
function exportGame() {
  const blob = new Blob([toText(snapshot())], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = `wildmote-${params.seed}-dia${clock.day}.json`;
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
$('importFile').onchange = async e => {
  const f = e.target.files[0]; e.target.value = '';
  if (!f) return;
  let data; try { data = JSON.parse(await f.text()); } catch { toast('Ese archivo no es una partida'); return; }
  if (data?.params) data.params.id = worlds.newId();                  // entra como un mundo más: no pisa a ninguno
  later(() => { if (loadGame(data)) { play(); saveGame('auto'); } else openHome(); });
};
let savedAt = performance.now();
setInterval(() => {                                                    // guardado automático, cada lo que diga Opciones
  if (!playing || !clock.speed || menu.isOpen || meter.busy || !settings.autosave || balancing(grid) || performance.now() - savedAt < settings.autosave * 60000) return;
  savedAt = performance.now(); saveGame('auto');
}, 5000);
document.addEventListener('visibilitychange', () => { if (document.hidden) saveGame('auto'); });   // en el celular, cambiar de aplicación puede ser el último aviso
window.addEventListener('pagehide', () => { feats.flush(); saveGame('auto', true); });
desk?.alCerrar(async () => !playing || !!grid.arena || await saveGame('auto'));        // el programa de Windows espera a que termine antes de cerrarse

// ---- menús ----
let worldReady = null;                                                 // id del mundo guardado que ya está abierto detrás del menú
const later = f => { menu.wait(); setTimeout(f, 40); };                // deja dibujar «Preparando el mundo» antes del trabajo pesado
function play() {
  brushSizes.clear(); brushSize = 1; nextBrush = null;
  playing = true; wild = false; worldReady = grid.arena ? null : params.id; feats.off.on = !!grid.arena; document.body.classList.toggle('duel', !!grid.arena); savedAt = performance.now();
  annals.reset(); kinTree.reset(); takeAlert(); godAt = -1e9; for (const k in heeded) delete heeded[k];
  menu.close(); $('panel').hidden = true; tools.setSpeed(1); resize(); fitView();
}
function openPause() {
  if (!playing || menu.isOpen) return;
  tools.pick('move'); tools.close(); closeSides(); annals.closeRecap(); $('toast').hidden = true; menu.pause();
}
function openHome() {
  featQueue = []; $('feat').hidden = true; annals.reset(); arenaHud.hide(); document.body.classList.remove('duel'); feats.off.on = false;
  kinTree.reset(); playing = false; ghost = null; syncGhost(); selected = null; thing = null; chase.stop(); showPanel(); showScent = showHeat = false; $('toast').hidden = true;
  if (document.body.classList.contains('minimal')) toggleMinimal();
  menu.home();
}
async function openWorld(id, kind = worlds.newest(worlds.get(id))) {
  if (worldReady === id && !playing) { play(); return; }
  menu.wait();
  try {
    const data = await worlds.load(id, kind); data.params.id = id; data.params.name = worlds.get(id).name;
    later(() => { if (loadGame(data)) play(); else openHome(); });
  } catch (err) { toast('No se pudo abrir: ' + err.message, 4000); openHome(); }
}
// Detrás del menú principal: el mundo de cerca, con la cámara que lo recorre despacio.
function homeView(now) {
  const W = map.W * TILE, H = map.H * TILE, t = now / 1000, z = Math.max(viewW / W, viewH / H) * 1.7;
  cam.z = z;
  cam.x = viewW / 2 - W * z * (0.5 + 0.13 * Math.sin(t / 41)); cam.y = viewH / 2 - H * z * (0.5 + 0.12 * Math.cos(t / 53));
}
// ---- el simulador de peleas ---- (world/arena.js, ui/arena-menu.js)
const POSE = (act, workAt, o) => ({ dir: 'side', act, workAt, ...o });
const FOLK_LOOK = { man: ['M', {}], woman: ['F', { hair: '#7a4a26' }], spear: ['M', POSE('thrust', 0, { lance: true, spear: true, helm: true, shield: 1 })], sword: ['M', POSE('slash', 0.3, { sword: true, helm: true, shield: 1 })], bow: ['M', POSE('bow', 0.7, { bow: true })],
  neander: ['M', POSE('thrust', 0, { spear: true }), 'neander'], orc: ['M', POSE('guard', 0, {}), 'orc'], dwarf: ['M', POSE('chop', 0.3, {}), 'dwarf'], elf: ['F', POSE('bow', 0.7, { bow: true }), 'elf'], alien: ['M', {}, 'alien'],
  orcclub: ['M', POSE('club', 0.25, { arms: 'club' }), 'orc'], orcspear: ['M', POSE('thrust', 0, { spear: true, shield: 1 }), 'orc'], dwarfhammer: ['M', POSE('maul', 0.25, { arms: 'maul' }), 'dwarf'], dwarfcross: ['M', POSE('bow', 0.5, { arms: 'crossbow', bow: true }), 'dwarf'],
  elfblades: ['F', POSE('blades', 0.2, { arms: 'blades' }), 'elf'], elfglaive: ['F', POSE('glaive', 0.2, { arms: 'glaive' }), 'elf'], alienray: ['M', POSE('beam', 0.3, {}), 'alien'] }, unitPics = {};
function unitImg(id, side = 0) {
  const F = FOLK_LOOK[id]; if (!F) return toolArt(TOOLS.find(t => (t.spawn ?? t.bug) === id) ?? { id, spawn: id }, icons);
  return unitPics[id + side] ??= fitIcon(humanFrame({ color: ['#c0504d', '#3f73c0'][side] ?? SIDES[side].color, hair: '#5a3a22', skin: '#d9a47a', ...(F[2] ? { race: F[2], skin: RACES[F[2]].skins[0], lamp: '#7ff0e0' } : {}) }, F[0], F[1]), 20);
}
function fight(setup) {
  later(() => { Object.assign(params, { seed: Math.floor(Math.random() * 99999), sea: 0.45, shape: 0.25, size: 0, start: 'god', fauna: 1, lifeless: true, arena: setup, id: null, name: 'Pelea' }); clock.tick = Math.round(TICKS_PER_DAY * 0.3); regenerate(); play(); });
}
const arenaHud = buildArenaHud($('duel'), $('verdict'), { img: unitImg, onStop: () => { slices.finish(); if (grid?.arena) grid.arena.stop = true; }, onAgain: () => fight(params.arena), onEdit: () => { openHome(); menu.fight(); }, onExit: () => openHome() });
const QUALITY = { auto: 2, high: 2, mid: 1.5, low: 1 };
function applySetting(k) {
  if (k === 'onBig') annals.option();
  if (k === 'showFps') meter.show(settings.showFps);
  if (k === 'quality' || k === 'fps') { maxRes = QUALITY[settings.quality] ?? 2; steps = null; speedWatch = settings.quality === 'auto' ? { n: 0, sum: 0, skip: 60, bad: 0, good: 0, low: false, again: false, done: false } : null; resize(); }
  else if (k === 'ui') { document.documentElement.style.setProperty('--ui', settings.ui / 100); document.documentElement.dataset.ui = settings.ui; }   // data-ui: para las reglas que dependen de si entra (index.html)
  else if (k === 'mute' || k.startsWith('vol')) { sound.volumes(); if (k !== 'mute') sound.sample(k); }   // y suena algo, para escuchar cómo quedó
}
// El contador de FPS y la medición (ui/meter.js). begin() deja todo quieto para medir y devuelve cómo volver a lo de antes.
const pixel = new Uint8Array(4); let drop1 = null;
const drawn = {
  settle() {                                                              // espera a que la placa termine: le pide un píxel. El lienzo 2D se copia a otro, porque leerlo lo dejaría lento para siempre
    if (gpuOn || shadersOn) { const gl = shaders.gl; gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel); return; }
    drop1 ??= new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true }); drop1.drawImage(cv, 0, 0, 1, 1, 0, 0, 1, 1); drop1.getImageData(0, 0, 1, 1);
  },
};
const meter = buildMeter($('meter'), $('fps'), {
  settle: drawn.settle,
  version: VERSION, tick: () => clock.tick, cap: () => settings.fps, speed: v => tools.setSpeed(v), draw: () => { startFrame(); draw(); },
  view(kind) {
    if (kind === 'far') { fitView(); return; }
    const [cx, cy] = village?.center ?? [map.W / 2, map.H / 2], z = kind === 'near' ? 6 : 3;
    cam.z = z; cam.x = viewW / 2 - (cx + 0.5) * TILE * z; cam.y = viewH / 2 - (cy + 0.5) * TILE * z;
  },
  begin() {
    const was = { x: cam.x, y: cam.y, z: cam.z, speed: clock.speed, res: maxRes, light: shadersOn };
    return () => { maxRes = was.res; setShaders(was.light); resize(); Object.assign(cam, { x: was.x, y: was.y, z: was.z }); tools.setSpeed(was.speed); };
  },
  qualities() {
    const real = window.devicePixelRatio || 1, sharp = [...new Set([2, 1.5, 1].map(v => Math.min(v, real)))], out = [];
    shaders ??= new Shaders(glCv);
    for (const light of shaders.ok ? [true, false] : [false]) for (const v of sharp) out.push([`${light ? 'con' : 'sin'} shaders, nitidez ${num1(v)}`, () => { maxRes = v; setShaders(light); resize(); }]);
    return out;
  },
  about() {
    const gl = shaders?.gl, x = gl?.getExtension('WEBGL_debug_renderer_info');
    return [`Pantalla: ${innerWidth}x${innerHeight}, ${num1(window.devicePixelRatio || 1)} puntos por píxel · se dibuja a ${num1(dpr)}`,
      `Placa: ${gl ? gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER) : 'sin placa'} · los seres los dibuja ${gpuOn ? 'la placa' : 'el lienzo 2D'}`,
      `Opciones: shaders ${shadersOn ? 'sí' : 'no'}${slowPref() ? ' (se apagaron solos)' : ''} · calidad ${settings.quality} · tope ${settings.fps || 'no'} · nubes ${settings.clouds ? 'sí' : 'no'}`];
  },
  crowd() {
    const people = [...world.query('Person')].length;
    return `Mundo: ${map.W}x${map.H} · ${dateText(clock.tick)} · ${people} aldeanos · ${[...world.query('Species', 'Health')].length - people} animales grandes · ${grid.critters.length} chicos · ${grid.bugs?.length ?? 0} bichos`;
  },
});
const num1 = v => String(Math.round(v * 100) / 100).replace('.', ',');
const menu = buildMenu($('menu'), {
  version: VERSION, current: () => params, clockText: () => dateText(clock.tick), landText: () => landText,
  shaders: { get on() { return shadersOn; }, get slow() { return !shadersOn && slowPref(); }, toggle: () => toggleShaders(), reset: () => { try { localStorage.removeItem('simuladorbox.shaders'); } catch {} setShaders(true); } },
  desk, fullscreen: desk ? { can: true, get on() { return desk.pantallaCompleta(); }, toggle: desk.cambiarPantalla } : { can: !!document.fullscreenEnabled, get on() { return !!document.fullscreenElement; }, toggle: () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => toast('El navegador no dejó poner pantalla completa')) },
  meter: { run: kind => { menu.close(); meter.run(kind); }, last: () => meter.result(), get saved() { return meter.saved; } },
  onSetting: applySetting, onLang: setLang, onVolume: () => sound.volumes(), onResume: () => menu.close(), onSave: () => saveGame(), onExport: exportGame, onImport: () => $('importFile').click(),
  onRestore: () => openWorld(params.id, 'manual'), onOpen: id => openWorld(id),
  onCreate: d => later(() => { Object.assign(params, d, { lifeless: d.start === 'empty', start: d.start === 'empty' ? 'god' : d.start, arena: null, id: worlds.newId() }); clock.tick = TICKS_PER_DAY * 0.25; regenerate(); play(); welcome(); saveGame('auto'); }),
  unitImg, onFight: setup => fight(setup), onEditFight: () => { openHome(); menu.fight(); }, onLeaveFight: () => openHome(),
  onDelete: async id => { if (worldReady === id) worldReady = null; await worlds.remove(id); },
  onExit: async () => { if (await saveGame('auto')) openHome(); else toast(`No se pudo guardar en ${PLACE}. Descargá una copia antes de salir`, 5000); },
  onRename: name => { params.name = name; worlds.rename(params.id, name); },
  onSea: v => { params.sea = v; terrainDirty = true; },
  onFauna: v => { const prev = params.fauna ?? 1; params.fauna = v; trimFauna(prev); },
});
desk?.alCambiarPantalla(() => document.dispatchEvent(new Event('fullscreenchange')));
let keepView = false;                                          // al cambiar de interfaz no se reencuadra el mapa
const ro = new ResizeObserver(() => { if (!map) return; resize(); if (keepView) keepView = false; else fitView(); });
// Interfaz mínima: solo el mundo, el reloj y este botón. La de gestión muestra todas las barras y paneles.
let showScent = false, showHeat = false;                      // de a uno: los dos pintan todo el mapa
const pressView = () => { for (const [id, on] of [['smell', showScent], ['heat', showHeat]]) document.querySelector(`[data-v="${id}"]`)?.setAttribute('aria-pressed', on); };
function toggleHeat() {
  showHeat = !showHeat; if (showHeat) showScent = false; pressView();
  toast(showHeat ? 'Calor: azul, frío · verde, templado · rojo, mucho calor. Es lo que sienten los animales.' : 'Filtro de calor apagado', showHeat ? 4000 : 1800);
}
function toggleScent() {
  showScent = !showScent; if (showScent) showHeat = false; pressView();
  if (showScent) toast('Olores: rojo cazadores · verde los que comen plantas · azul la gente · violeta carroña · ámbar marcas · amarillo nidos y hormigueros · rosa hembras en celo · gris humo. El viento los corre.', 5000);
}
// Planos: se muestran o esconden desde Ver (tecla P). Solo cambia el dibujo: la obra sigue.
function togglePlans() {
  setSetting('plans', !settings.plans);
  document.querySelector('[data-v="plans"]')?.setAttribute('aria-pressed', settings.plans);
  toast(settings.plans ? 'Planos a la vista' : 'Planos escondidos: los aldeanos siguen construyendo');
}
// Fronteras de los reinos (render/borders.js): solo cambia el dibujo (tecla K).
function toggleBorders() {
  setSetting('borders', !settings.borders);
  document.querySelector('[data-v="borders"]')?.setAttribute('aria-pressed', settings.borders);
  toast(!settings.borders ? 'Fronteras escondidas: la tierra sigue siendo de cada reino' : village ? 'Fronteras a la vista' : 'Fronteras a la vista: van a aparecer cuando haya un pueblo');
}
// Rutas de comercio: solo cambia el dibujo, los comerciantes siguen viajando.
function toggleRoutes() {
  setSetting('routes', !settings.routes);
  document.querySelector('[data-v="routes"]')?.setAttribute('aria-pressed', settings.routes);
  if (!settings.routes) { toast('Rutas de comercio escondidas'); return; }
  const go = village ? travelers(world, village).length : 0, some = go > 0 || (village && allVillages(village).some(v => v.deals?.length));
  toast(!some ? 'Todavía ningún pueblo comerció con otro: cuando alguien salga de viaje, se va a ver su camino' : `Rutas de comercio a la vista${go ? ` · ${many(go, 'persona de viaje', 'personas de viaje')}` : ''}`, 3500);
}
// Carteles de la mente del animal elegido (render/mind-overlay.js), con sus líneas y círculos: se prenden y apagan todos
// juntos desde Ver (tecla C). Solo cambia el dibujo: el animal sigue viendo, oyendo y recordando.
function toggleSigns() {
  setSetting('signs', !settings.signs);
  document.querySelector('[data-v="signs"]')?.setAttribute('aria-pressed', settings.signs);
  toast(settings.signs ? 'Carteles a la vista: tocá un animal para verlos' : 'Carteles escondidos');
}
// Los nombres que puso quien juega (render/arena.js): aparte de los carteles, porque los pidió con su propio botón (tecla N).
function toggleNames() {
  setSetting('names', !settings.names);
  document.querySelector('[data-v="names"]')?.setAttribute('aria-pressed', settings.names);
  toast(settings.names ? 'Nombres a la vista' : 'Nombres escondidos');
}
// Lo que tapa a alguien se aclara para que se lo vea, o queda entero (render/entity-render.js, fadeTo).
function toggleThrough() {
  setSetting('seeThrough', !settings.seeThrough);
  document.querySelector('[data-v="through"]')?.setAttribute('aria-pressed', settings.seeThrough);
  toast(settings.seeThrough ? 'Transparencia prendida: se ve a quien pasa por detrás' : 'Transparencia apagada: los árboles y las rocas quedan enteros');
}
// Shaders: se prenden y apagan desde Ver (tecla L) y se recuerda la elección.
let shaders = null, shadersOn = false, speedWatch = null;
const pref = (v) => { try { if (v === undefined) return localStorage.getItem('simuladorbox.shaders'); localStorage.setItem('simuladorbox.shaders', v); } catch {} return null; };
const slowPref = v => { try { if (v === undefined) return !!localStorage.getItem('simuladorbox.shadersLento'); localStorage.setItem('simuladorbox.shadersLento', v ? '1' : ''); } catch {} return false; };   // ¿se apagaron solos?
// Los sprites los dibuja la placa de video (gpu.js) si hay una de verdad; si no, el lienzo 2D. Para probar: ?sprites=2d o ?sprites=placa.
let gpu = null, gpuOn = false;
const relayPref = !new URLSearchParams(location.search).has('entero');       // ?entero: sin relevos, para comparar
const spritesPref = new URLSearchParams(location.search).get('sprites');
function setGpu(on) {
  if (on && !gpu) { shaders ??= new Shaders(glCv); if (shaders.gl) gpu = new GpuPainter(shaders.gl); }
  gpuOn = !!(on && gpu?.ok);
  glCv.hidden = topCv.hidden = !shadersOn && !gpuOn; resize();
  return gpuOn === on;
}
glCv.addEventListener('webglcontextrestored', () => setTimeout(() => { if (wantGpu()) setGpu(true); if (pref() !== '0') setShaders(true); }));
const wantGpu = () => { shaders ??= new Shaders(glCv); return !!shaders.gl && spritesPref !== '2d' && (spritesPref === 'placa' || GpuPainter.real(shaders.gl)); };
function setShaders(on) {
  if (on) shaders ??= new Shaders(glCv);
  shadersOn = on && shaders.ok;
  glCv.hidden = topCv.hidden = !shadersOn && !gpuOn;
  return shadersOn === on;
}
function toggleShaders() {
  const on = !shadersOn;
  if (speedWatch) speedWatch.undo = null;                      // si los eligió la persona, no se tocan más solos
  if (!setShaders(on)) { toast('Este dispositivo no puede usar shaders'); return; }
  pref(on ? '1' : '0'); slowPref(false); toast(on ? 'Shaders prendidos' : 'Shaders apagados');
}
// Cuida que el juego ande fluido: si va a menos de 50 cuadros por segundo, prueba de a una cosa (dibujar con menos
// píxeles, apagar los shaders si la persona no los eligió) y la deja solo si sirvió. Si nada sirve (el teléfono en ahorro
// de batería va a 30 por más que se dibuje menos), deja todo como estaba y no insiste.
// Pasar los sprites de la placa al lienzo 2D no es un paso más: entre una medición y la otra el mundo cambia, a veces parecía que servía
// y el juego quedaba sin la placa, a la mitad de velocidad (le pasó al dueño en su PC). Eso lo decide solo softwareGl().
let steps = null;
function qualitySteps(avg) {
  const real = window.devicePixelRatio || 1, res = v => ({ on: () => { const old = maxRes; maxRes = v; resize(); return () => { maxRes = old; resize(); }; }, sharp: true }), out = [];
  if (Math.min(real, maxRes) > 1.5) out.push(res(1.5));
  if (Math.min(real, maxRes) > 1) out.push(res(1));
  if (shadersOn && pref() !== '1') out.push({ shaders: true, on: () => { setShaders(false); return () => setShaders(true); } });
  if (gpuOn && !spritesPref) out[avg > 50 ? 'unshift' : 'push']({ on: () => { if (softwareGl()) { setGpu(false); if (pref() !== '1') setShaders(false); noBoard(); } return null; } });
  return out;
}
// Algunos navegadores (Brave) esconden el nombre de la placa, así que no se sabe si es de verdad o si la imitan con el procesador porque la aceleración
// está apagada. Se prueba: el mismo momento dibujado de las dos maneras, intercalado y esperando a que termine. Todo en un solo cuadro, no se llega a ver.
function softwareGl() {
  const time = on => { setGpu(on); const a = performance.now(); draw(); drawn.settle(); return performance.now() - a; }, best = { true: [], false: [] };
  time(false); const first = time(true);
  const times = first > 100 ? 2 : 4;                     // si va lentísimo, menos veces: que no se note el parate
  for (let i = 0; i < times; i++) for (const on of [true, false]) best[on].push(time(on));
  setGpu(true); draw();
  const mid = l => l.sort((a, b) => a - b)[l.length >> 2];
  return mid(best.true) > 30 && mid(best.false) < mid(best.true) * 0.75;
}
let boardTold = false;
function noBoard() { if (boardTold || spritesPref) return; boardTold = true; toast('El navegador no está usando la placa de video y por eso el juego va lento. Prendé la «aceleración por hardware» en su configuración.', 12000); }
function watchSpeed(dt) {
  if (shadersOn && !shaders.ok) setShaders(false);              // el navegador soltó la placa de video
  if (!speedWatch || meter.busy || dt > 1500 || clock.speed > 3 || !viewW) return;   // a x10 lo que pesa es la simulación, no el dibujo
  const w = speedWatch;
  if (w.skip > 0) { w.skip--; return; }                         // los primeros cuadros después de un cambio no cuentan
  w.sum += dt;
  if (++w.n < 60 && w.sum < 4000) return;                       // si va lentísimo no se esperan 60 cuadros
  const avg = w.sum / w.n; w.sum = w.n = 0;
  if (w.undo) {                                                 // ¿sirvió lo último que se probó?
    if (avg > w.was * 0.88) w.undo();
    else if (w.step.sharp) w.low = true;
    else if (w.step.shaders) { pref('0'); slowPref(true); toast('Apagué los shaders porque el juego iba lento. Se prenden en Opciones → Gráficos.', 5000); }
    w.undo = null; w.skip = 20; return;
  }
  // Hace falta que vaya lento dos veces seguidas: los primeros segundos de un mundo (armar dibujos, acelerar el código) no dicen cómo va a andar. Y si bajó la
  // nitidez y después anduvo bien un buen rato, prueba una sola vez volver a la de antes: en los aparatos del dueño quedaba en 1 y sobraba lugar (v950).
  if (avg < (settings.fps === 30 ? 44 : 20)) {
    w.bad = 0;
    if (w.low && !w.again && ++w.good >= 30) { w.again = true; w.low = w.done = false; w.skip = 20; steps = null; maxRes = QUALITY[settings.quality] ?? 2; resize(); }
    return;
  }
  w.good = 0; if (w.done || ++w.bad < 2) return;
  w.bad = 0;
  if (!gpuOn) noBoard();                                       // va lento y no hay placa que ayude
  steps ??= qualitySteps(avg);
  w.step = steps.shift();
  if (!w.step) { if (w.low && !w.again) w.done = true; else speedWatch = null; return; }
  if (w.step.shaders && (!shadersOn || pref() === '1')) return;   // ya están apagados, o los eligió la persona
  w.was = avg; w.undo = w.step.on(); w.skip = 20;
}
applySetting('quality'); applySetting('ui'); applySetting('showFps');
if (wantGpu()) setGpu(true);
if (pref() !== '0') setShaders(true);
function toggleMinimal() {
  const on = document.body.classList.toggle('minimal');
  keepView = true;
  $('uiBtn').setAttribute('aria-pressed', on); $('uiBtn').querySelector('img').src = on ? iconURL('full') : landIcon('minimal');
  $('uiBtn').title = on ? 'Volver a la interfaz de gestión (H)' : 'Interfaz mínima: solo el mundo (H)';
  try { localStorage.setItem('simuladorbox.minimal', on ? '1' : ''); } catch {}
}
$('uiBtn').onclick = toggleMinimal;
try { if (localStorage.getItem('simuladorbox.minimal')) toggleMinimal(); } catch {}
ro.observe(stage);

// Conserva semilla y ajustes si la página se recarga en caliente.
window.claude?.hot?.snapshot?.(() => ({ ...params }));
async function start(saved) {
  Object.assign(params, saved || {});
  givenNames(ALL_TOWNS);                                                     // los nombres de pueblo sin traducción quedan como están
  properNames([PEOPLE, ...Object.values(PET_NAMES)].flatMap(l => [...l.M, ...l.F]).concat(Object.values(RACES).filter(r => r !== RACES.orc && r !== RACES.elf).flatMap(r => r.towns)));
  await setLang(settings.lang);
  resize();
  const direct = saved?.seed != null || new URLSearchParams(location.search).has('jugar');   // ?jugar (o recarga en caliente): sin pasar por el menú
  const opened = Promise.race([worlds.open(), new Promise((_, no) => setTimeout(no, 4000))]).catch(() => {});   // sin permiso para guardar se juega igual
  if (direct) { params.id ??= worlds.newId(); params.name ||= worlds.nameFor(params.seed); regenerate(); play(); welcome(); }
  else {
    menu.wait(); await opened;
    const last = worlds.list()[0]; let data = null;
    if (last) try { data = await worlds.load(last.id, worlds.newest(last)); data.params.id = last.id; data.params.name = last.name; } catch {}
    if (data && loadGame(data, true)) worldReady = last.id;
    else { regenerate(); wild = true; }                               // primera vez: un mundo de muestra que vive detrás del menú
    openHome();
  }
  requestAnimationFrame(t => { last = t; frame(t); });
}
// Para pruebas automáticas: acceso al estado y un atajo para simular rápido.
window.__sb = { ficha: () => showPanel(), town: id => openTown({ k: 'town', id }), rewind: o => (slices.finish(), rewind(world, grid, typeof o === 'object' ? { c: o } : { e: o }, clock.tick)), antidote: o => (slices.finish(), antidote(o)), zombify: e => zombify(world, grid, { e }, clock.tick), mutate: e => (slices.finish(), mutagen(world, grid, typeof e === 'object' ? { [e.k === 'spider' ? 'b' : 'c']: e } : { e }, clock.tick)), kinTree, exportGame, measure: k => meter.run(k), ship: (x, y) => (slices.finish(), callShip(grid, x, y, clock.tick, rng)), wave: (x, y) => (slices.finish(), startWave(grid, x, y, clock.tick, rng)), revive: t => (slices.finish(), revive(world, grid, village, deadAt(world, t), clock.tick)), bless: (o, v) => bless(world, grid, o, v, clock.tick), ideas: o => ideasFor(world, village, o), whisper: (o, k, at) => (slices.finish(), sayTo(o, k, at)), voice: o => voiceStatus(world, o), fight: setup => fight(setup), relay: v => (v === undefined || (relay.full = v), { on: relaying, full: relay.full, light: relay.light, most: relay.most, cuts: relay.cuts }), poses: poseLoad, pick: (x, y, touch) => pickAt(x, y, touch), snapshot: () => toText(snapshot()), load: s => loadGame(JSON.parse(s), true), overlaps: () => overlaps(grid, world), god: (id, x, y) => (slices.finish(), id === 'sun' ? toggleSun(grid, clock.tick) : id === 'rain' ? toggleRain(grid) : id === 'balance' ? tipBalance(world, grid, rng, x, y, clock.speed) : id === 'bolt' ? strike(world, grid, rng, clock.tick, x, y) : id === 'tornado' ? newTornado(grid, x, y, clock.tick, rng) : POUR_TOOLS.has(id) ? pour(grid, id, x, y, clock.tick, rng) : id === 'plague' ? sicken(world, grid, x, clock.tick) : id === 'zombie' ? zombify(world, grid, x, clock.tick) : id === 'cure' ? cureZ(world, grid, village, x, clock.tick) : id === 'quake' ? startQuake(world, grid, x, y, clock.tick, rng) : BOMB_TOOLS.has(id) ? drop(grid, id, x, y, clock.tick, rng) : null), get held() { return held; }, get gpu() { return gpuOn ? gpu : null; }, sprites: on => setGpu(on), draw: () => { startFrame(); draw(); }, get world() { return world; }, get grid() { return grid; }, get village() { return village; }, get clock() { return clock; }, get cam() { return cam; }, get map() { return map; }, get stats() { return stats; }, sound, get playing() { return playing; }, simulate: n => { slices.finish(); for (let i = 0; i < n; i++) { clock.step(); simulate(); } }, summon: (x, y, race) => { slices.finish(); return summonVillager(x, y, race); }, params, select: (e, t) => { selected = e ?? null; thing = t ?? null; }, paint: (x, y, r, kind) => { brush(map, x, y, r, kind, params.sea); terrainDirty = true; } };
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});

if (matchMedia('(pointer:coarse)').matches)                       // celulares y tabletas: la ayuda habla de toques, no de clics
  $('info').innerHTML = '<small>Señalás</small><strong>Explorá el mapa</strong>Dos dedos para mover y acercar';
