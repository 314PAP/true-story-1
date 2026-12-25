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
- `levels.ts` — `TOWER_LEVEL` (Patro 1 U-chodby `8 × 4,2 m` + dvě `4 × 1,5 m`, 8 pásů), `SIDE_APARTMENT_LEVELS` (4 vedlejší byty bokem pro výdělek mezi patry), `CAMPAIGN_LEVELS`, `UPGRADES`, `buildDailyLevel`.
- `worldNav.ts` — čistá logika navigace (union-kolize bez bariér na přechodech do chodbiček, `WALL_PAD = 0.16`): `isPointInRooms`, `moveWithCollision`, `getLevelSpawn`, `clampToNearestRoom`, `getWorkZones`, `distance2D`.
- `worldNav.test.ts` — unit testy půdorysu, uzavřených stěn schodiště (`x = ±2.5`), průjezdu Kachny do obou chodbiček a BFS dosažitelnosti všech pracovních zón.
- `pokornyCalls.ts` — 3 reakce na hovor Pokorného (`calm`, `funny`, `firm`), eskalace podle patra a limit `MAX_POKORNY_CALLS_PER_FLOOR = 2` (`canPokornyCallAgain`).
- `crewStress.ts` — logika pracovních rolí a stupňovaného stresu kolegů Perryho, Jiříka a Juveho (`calm` → `worried` → `stressed` → `panicked`) bez opakování.
- `crewMishaps.ts` — krátké vtipné události na zakázce (vysypaný vysavač, rozlitý kyblík lepidla, zamotaný kabel, spadlá lišta).
- `towerFloors.ts` — generátor 16 pater paneláku (`Patro 1`–`16`, finále s Pokorným v 16. patře).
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
- `outdoorBuilder.ts` — `buildCaravanWorld` a `buildRaceWorld` (karavan, domek, pes, krystal, závod v kačákách, schody).
- `towerBuilder.ts` — `buildTowerSketchStructure` a `addApartmentDoor`: sokl diorámatu, zařízené výřezy bytů BYT 1/2, pilastry, kazetové dveře, zvonky, nástěnka, hasičák, svítidla, detaily výtahů a světlo nad schodištěm.
- `stairwellBuilder.ts` — `buildTowerStairwell`: dvouramenné panelákové schodiště s hloubkovým stínováním stupňů (1. rameno `DOLŮ →` ze dveří `SCHODY` na zapuštěnou `PODESTA ↺`, 2. rameno dál dolů na `← DOLŮ`, opačně nahoru).
- `sceneBuilder.ts` — `buildSceneWorld`: `MeshPhysicalMaterial` s `clearcoat` pro položené PVC, role skryté po položení (`pvcRolls`), spoje zmizí po svaření, NPC Perry/Jiřík/Juve.
- `jobController.ts` — `JobWalkController`: pohyb WASD/šipky/joystick/klepnutí na podlahu (`lockMoveKeys` při svařování), kolize, animace chůze, postup pracovních kroků přímo v zónách.
- `ThreeViewport.tsx` — `ThreeViewport`: WebGLRenderer, světla a stíny (`2048` desktop / `1024` mobil + `corridorGlow`), barevné částice podle kroku, napojení `CrewAnimator`.

## Rozhraní (`src/components/` a `src/`)
- `src/App.tsx` — hlavní shell hry, stavový automat, napojení 16 pater, hovorů Pokorného, `BeerNightModal` a `FinaleCutscene`.
- `src/index.css` — poměrový layout, `clamp()` písmo, `env(safe-area-inset-*)`, 48 px dotyková tlačítka.
- `src/components/LoadingScreen.tsx`, `MainMenu.tsx`, `ModeSelectModal.tsx` — úvodní obrazovky včetně postupu hlavní zakázky (16 pater), karet vedlejších bytů bokem, zamykání pater v záložce „16 pater“ a Pivní noci.
- `src/components/PlayScreen.tsx` — zjednodušená horní lišta (jen název zakázky a krok), `MishapBanner`, `TouchJoystick`, `JobMinigameDock` nebo `RaceOverlay`.
- `src/components/MishapBanner.tsx` — panel krátkých úkolů navíc při průšvihu kolegů (zamést, nabrat lepidlo, rozmotat kabel, srovnat lišty).
- `src/components/TouchJoystick.tsx` — responzivní virtuální joystick pro ovládání pohybu.
- `src/components/JobMinigameDock.tsx` — kontextový panel průběhu kroků v 3D zónách, 1klikové vyválcování po lepení obou polovin, sjednocené prořezání+svařování s klávesnicí (`A/D`/šipky/`Space`) a `ref` bez vnořeného `setState`, 3 volby reakce na hovor Pokorného.
- `src/components/BeerNightModal.tsx` — mezihra Pivní noc s Pokorným (držení rovnováhy, odmítání piv, pití vody).
- `src/components/StepWidgets.tsx` — widgety pro 2 skupiny pásů (4× hlavní + 4× chodbičky), širší dotykovou/myšovou lištu svařování listerkou a lepení soklů nožem a lepidlem.
- `src/components/FinaleCutscene.tsx` — konec hry po porážce bosse Pokorného: složka „nePokorný“, potitulková scéna po 15 letech a hláška o náhodné podobnosti.
- `src/components/ResultModal.tsx` — výsledek, jméno + skóre, sdílení, další patro a přehrání potitulkové scény.
- `src/components/RaceOverlay.tsx`, `CaravanPanel.tsx`, `SubModals.tsx`, `UpdateBanner.tsx`, `PWAInstallButton.tsx` — ostatní panely a PWA podpora.
