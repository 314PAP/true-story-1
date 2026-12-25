# MAPA.md — True Story 1: Mistr podlahář

Stručná orientační mapa projektu. Každý zdrojový soubor má pod 420 řádků.

## Konfigurace a nasazení
- `index.html` — HTML vstup, čeština, `viewport-fit=cover` pro notch, manifest a PWA ikony.
- `vite.config.ts` — Vite build s `base: process.env.VITE_BASE_PATH || './'`, `__APP_VERSION__`, `__BUILD_ID__` a pluginem pro verzování `dist/sw.js`.
- `tsconfig.json` — TypeScript konfigurace.
- `package.json` — závislosti (`three`, `firebase`, `lucide-react`, `react`, `tailwindcss`).
- `vercel.json` — statické nasazení na Vercel, `no-cache` pro `sw.js` a `index.html`.
- `.github/workflows/pages.yml` — nasazení na GitHub Pages (`npm install`, bez `cache: npm`, `VITE_BASE_PATH=/true-story-1/`, `configure-pages@v5`).
- `firestore.rules` — bezpečnostní pravidla pro `/leaderboard/{entryId}`.
- `firebase-blueprint.json` — schema entity `LeaderboardEntry`.
- `public/manifest.webmanifest` — PWA manifest.
- `public/sw.js` — offline service worker (`truestory1-cache-${BUILD_ID}`) s úklidem starých cache a `SKIP_WAITING`.
- `public/icon.svg`, `public/pwa-192x192.png`, `public/pwa-512x512.png`, `public/apple-touch-icon.png`, `public/pwa-maskable-512x512.png` — vlastní π ikona.

## Herní logika (`src/game/`)
- `types.ts` — typy a konstanty (`STEP_ORDER`, `APP_VERSION`, `BUILD_ID`, `LevelDef`, `SaveData`, `WorkZone`, `JobHudState`, `JobRunResult`).
- `i18nCs.ts`, `i18nEn.ts`, `i18n.ts` — rozdělený CZ/EN slovník, `t(lang, key)`, `stepTitleKey`, `stepHintKey`.
- `story.ts` — postavy (Pipap blond dredy + oranžové oblečení, krátkovlasí Perry, Jiřík a Juve — bez Pepy na zakázce, malý tlustý černovlasý Pokorný), šťavnaté hlášky bez opakování `pickQuote`, `pickStepQuote`, `getStorySummary`.
- `levels.ts` — `TOWER_LEVEL` (Patro 1 U-chodby `8 × 4,2 m` + dvě `4 × 1,5 m`, 8 pásů), `SIDE_APARTMENT_LEVELS` (4 vedlejší byty bokem včetně kuchyňského PVC), `CAMPAIGN_LEVELS`, `UPGRADES`, `buildDailyLevel`, `resolveAutostartLevel`, `getNextSideLevel`.
- `worldNav.ts` — čistá logika navigace (union-kolize bez bariér na přechodech do chodbiček, `WALL_PAD = 0.16`): `isPointInRooms`, `moveWithCollision`, `getLevelSpawn`, `clampToNearestRoom`, `getWorkZones`, `distance2D`.
- `worldNav.test.ts` — unit testy půdorysu, uzavřených stěn schodiště (`x = ±2.5`), průjezdu Kachny do obou chodbiček a BFS dosažitelnosti všech pracovních zón.
- `pokornyCalls.ts` — 3 reakce na hovor Pokorného (`calm`, `funny`, `firm`), eskalace podle patra a limit `MAX_POKORNY_CALLS_PER_FLOOR = 2` (`canPokornyCallAgain`).
- `crewStress.ts` — logika pracovních rolí a stupňovaného stresu kolegů Perryho, Jiříka a Juveho (`calm` → `worried` → `stressed` → `panicked`) bez opakování.
- `crewMishaps.ts` — rotující události na zakázce (7 typů včetně vysavače, lepidla, kabelu, lišty, nože, penetrace a kafe) s vyřazením již zobrazených událostí.
- `towerFloors.ts` — generátor 16 shodných pater paneláku (`pvc_grey`, `Patro 1`–`16`, finále s Pokorným v 16. patře).
- `beerNight.ts` — čistá logika mezihry Pivní noc (rovnováha, odmítání piv, pití vody, výdrž Pipapa).
- `features.test.ts` — unit testy voleb Pokorného, 16 pater a mezihry Pivní noc.
- `rules.ts`, `rules.test.ts` — skórování, odpad, odznaky, denní série, výzvy a testy.
- `audio.ts` — třída `SoundEngine` (`soundEngine`) pro WebAudio zvuky a vibrace.
- `storage.ts` — `DEFAULT_SETTINGS`, `DEFAULT_SAVE` (včetně `towerProgressFloor` 1–16 a `towerCompleted`), ukládání do `localStorage`.
- `firebase.ts` — `FIREBASE_FALLBACK_CONFIG` s tichým lokálním fallbackem.

## 3D engine (`src/three/`)
- `textures.ts` — `createTexturePack`, procedurální PBR `CanvasTexture` (výrazný teracový vinyl + `pvcRoughness`, omítka paneláku s pruhem, broušený nerez výtahů).
- `props.ts` — 3D rekvizity a nářadí (`buildKachnaModel`, zelená `buildListerkaModel` podle fotky s chromovou přírubou, tryskou a stočeným kabelem, `buildKacakyModel`, `buildPvcRoll`, `buildCaravanGroup`).
- `stepTools.ts` — všech 7 3D nástrojů pro pracovní kroky (`stepToToolKey`, `buildVacuumModel`, `buildPrimerRollerModel`, `buildKnifeModel`, `buildGlueTrowelModel`, `buildSkirtingToolModel` s lepidlem a nožem na lepení soklů, `buildAllStepTools`).
- `models.ts` — 3D modely postav s pracovním opaskem a nákoleníky (`buildPipapModel`, `buildPepaModel`, `buildPerryModel`, `buildJirikModel`, `buildJuveModel`, `buildPokornyModel`), `animateCharacterWalk` a `animateCharacterWeld`.
- `crewAnimator.ts` — `CrewAnimator`: aktivní pohyb, měření, nošení a stupňované nervózní chování kolegů podle tlaku Pokorného (až panika Jiříka).
- `outdoorBuilder.ts` — `buildCaravanWorld` a `buildRaceWorld` (karavan, kamenné šlapáky, lucerna, miska pro psa, 52 m chodba s kužely a AI Perrym pro závod v kačákách, 42 schodů se zábradlím).
- `towerBuilder.ts` — `buildTowerSketchStructure` a `addApartmentDoor`: U-sokl kolem schodiště bez průniku do jámy, zařízené výřezy bytů BYT 1/2, obměna dekorů dveří podle patra, rohožky viditelné až při soklování (`doormats`), svítidla a výtahy bez koplanárních ploch.
- `roomDecorBuilder.ts` — `buildNonTowerRoomDecor`: detailní 3D interiéry kuchyně, kanceláře a vedlejších bytů (linka, stůl, okna, radiátory, krabice, rostliny, oddělený sokl a dveřní rohožky).
- `stairwellBuilder.ts` — `buildTowerStairwell`: dvouramenné panelákové schodiště se striktně oddělenými bloky (žádný překryv stupňů, podest, bočnic ani stěn) a jemnou teracovou texturou bez moaré a stínového blikání.
- `floorGeometry.ts` — `traceRoomsContours`, `buildUnifiedConcreteGeometry`, `buildUnifiedOverlayGeometry`: sjednocená bezespárová geometrie podlahy a spojité světové UV mapování napříč všemi místnostmi (žádné falešné spáry před pokládkou PVC).
- `sceneBuilder.ts` — `buildSceneWorld`: jednotný podkladový beton i položené PVC (`MeshPhysicalMaterial`), spáry viditelné výhradně po položení až do svaření (`glue1`..`weld`), rohožky až při soklování (`skirting`), lišty dle rozměru místnosti.
- `jobController.ts` — `JobWalkController`: pohyb WASD/šipky/joystick/klepnutí na podlahu, `runId` reset při opakováních, postup kroků v zónách.
- `ThreeViewport.tsx` — `ThreeViewport`: WebGLRenderer (`near = 0.5`, shadow bias `-0.0008`), adaptivní kamera pro libovolný poměr stran, animace chůze/jízdy v závodech, ovládání viditelnosti rohožek, spojů a rolí.

## Rozhraní (`src/components/` a `src/`)
- `src/App.tsx` — hlavní shell hry, stavový automat, napojení 16 pater, hovorů Pokorného, `BeerNightModal` a `FinaleCutscene`.
- `src/index.css` — plně fluidní pódium v bezpečné zóně (`env(safe-area-inset-*)`), poměrové `clamp()` písmo, adaptivní `.menu-shell` / `.menu-grid` pro PC i mobily na šířku/výšku, 48 px dotyková tlačítka.
- `src/components/LoadingScreen.tsx`, `MainMenu.tsx`, `ModeSelectModal.tsx` — responzivní úvodní obrazovky bez ořezu s jediným odkazem `PIPAP : DEV`, pamětí aktivní záložky a srozumitelnými popisy pater i závodů.
- `src/components/PlayScreen.tsx` — zjednodušená horní lišta, `MishapBanner` s rotací průšvihů, `TouchJoystick`, `JobMinigameDock` nebo `RaceOverlay`.
- `src/components/MishapBanner.tsx` — panel krátkých úkolů navíc při průšvihu kolegů s pamětí již zobrazených událostí.
- `src/components/TouchJoystick.tsx` — responzivní virtuální joystick pro ovládání pohybu.
- `src/components/JobMinigameDock.tsx` — kontextový panel průběhu kroků, délky a popisky pásů přizpůsobené místnosti (kuchyně / byt / věžák), svařování i reakce na Pokorného.
- `src/components/BeerNightModal.tsx` — mezihra Pivní noc s Pokorným (držení rovnováhy, odmítání piv, pití vody).
- `src/components/StepWidgets.tsx` — widgety pro řezání pásů, svařování listerkou a lepení soklů.
- `src/components/FinaleCutscene.tsx` — konec hry po porážce bosse Pokorného: složka „nePokorný“, potitulková scéna po 15 letech.
- `src/components/ResultModal.tsx` — výsledek, jméno + skóre, sdílení, plynulé pokračování na další patro/zakázku, Výběr zakázek a jediné tlačítko Menu.
- `src/components/UpdateBanner.tsx` — registrace service workeru výhradně v produkčním buildu (čistý úklid v devu bez chyb konzole).
- `src/components/RaceOverlay.tsx`, `CaravanPanel.tsx`, `SubModals.tsx`, `PWAInstallButton.tsx` — závody v kačákách (odraz + vyhýbání kuželům proti AI/2P), výběh po schodech, karavan a pauza.
