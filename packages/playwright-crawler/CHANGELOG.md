# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

# [4.0.0](https://github.com/apify/crawlee/compare/v3.18.1...v4.0.0) (2026-12-03)

### Bug Fixes

* **adaptive-crawler:** Unify deferred cleanup order with BasicCrawler ([#4328](https://github.com/apify/crawlee/issues/4328)) ([8bdd6b0](https://github.com/apify/crawlee/commit/8bdd6b0b9582c96482ad44339fdaefea485169a3))
* **adaptive:** Handle ignoreTlsErrors, additionalMimeTypes and ignoreIframes options ([#4517](https://github.com/apify/crawlee/issues/4517)) ([54f2463](https://github.com/apify/crawlee/commit/54f2463a31dfd4a7d2917be2d1b6db63707e2b5c)), closes [#4260](https://github.com/apify/crawlee/issues/4260)
* **basic:** reject duplicate crawler IDs ([#4522](https://github.com/apify/crawlee/issues/4522)) ([af48580](https://github.com/apify/crawlee/commit/af48580c87e4e7a82c40776704f782857b70d758)), closes [#4516](https://github.com/apify/crawlee/issues/4516)
* close the page of a timed-out adaptive browser attempt right away ([#4371](https://github.com/apify/crawlee/issues/4371)) ([80ec501](https://github.com/apify/crawlee/commit/80ec50162041cac8f85edbcc0031466ae4b68541)), closes [#4370](https://github.com/apify/crawlee/issues/4370)
* don't ship `idcac-playwright` as a hard dependency ([#3977](https://github.com/apify/crawlee/issues/3977)) ([c596d23](https://github.com/apify/crawlee/commit/c596d23872c11f3d064f01a9589b25b0e230de0a))
* keep the adaptive crawler's detection rerun from seeing afterStorageCommit writes ([#4310](https://github.com/apify/crawlee/issues/4310)) ([79ae888](https://github.com/apify/crawlee/commit/79ae8889a274af6f2d88116ab06250381064a071)), closes [#4296](https://github.com/apify/crawlee/issues/4296) [#4309](https://github.com/apify/crawlee/issues/4309)
* let the adaptive crawler's navigation window be set and extended ([#4219](https://github.com/apify/crawlee/issues/4219)) ([7038553](https://github.com/apify/crawlee/commit/7038553c009b2dafc6ebcf48b9396d9480f1245c)), closes [#4182](https://github.com/apify/crawlee/issues/4182) [#4088](https://github.com/apify/crawlee/issues/4088)
* Make response and enqueueLinks in adaptive crawler context consistent ([#4279](https://github.com/apify/crawlee/issues/4279)) ([a2029cd](https://github.com/apify/crawlee/commit/a2029cdcb15c4e8646a1d9179a8a5fbd101efda6)), closes [#4273](https://github.com/apify/crawlee/issues/4273)
* **playwright:** add `extractLinks` and type the `enqueueLinks` result on the adaptive crawler context ([#4468](https://github.com/apify/crawlee/issues/4468)) ([7071fcc](https://github.com/apify/crawlee/commit/7071fcca528f8e063b5a1b0642806246068c1cdd)), closes [#4452](https://github.com/apify/crawlee/issues/4452)
* **playwright:** give the adaptive error handlers the failed attempt's context ([#4389](https://github.com/apify/crawlee/issues/4389)) ([7b0245f](https://github.com/apify/crawlee/commit/7b0245f9f0e705d5ab680fa2f74f961af944c705)), closes [#4386](https://github.com/apify/crawlee/issues/4386) [#3873](https://github.com/apify/crawlee/issues/3873) [#4371](https://github.com/apify/crawlee/issues/4371)
* **playwright:** handle adaptive browser responses without a body ([#4387](https://github.com/apify/crawlee/issues/4387)) ([4774033](https://github.com/apify/crawlee/commit/477403367a4adb75967092a06aa6e0dc94c11ae6)), closes [#4384](https://github.com/apify/crawlee/issues/4384) [#4279](https://github.com/apify/crawlee/issues/4279)
* **playwright:** include downloads started by navigation in `listDownloads()` ([#4456](https://github.com/apify/crawlee/issues/4456)) ([c3b2ef4](https://github.com/apify/crawlee/commit/c3b2ef42fa35a40b385e42ee9d7b34c320a7b5c8))
* **playwright:** keep detecting a Cloudflare challenge that navigates itself ([#4170](https://github.com/apify/crawlee/issues/4170)) ([f90b51c](https://github.com/apify/crawlee/commit/f90b51c9841eb31124e1cd89a1dffd250d842d33))
* **playwright:** keep repeated headers in the adaptive browser response ([#4321](https://github.com/apify/crawlee/issues/4321)) ([c95035a](https://github.com/apify/crawlee/commit/c95035a114c424542a70d9215f07644a8d21b496))
* **playwright:** poll for late-rendered Cloudflare challenge markup ([#4031](https://github.com/apify/crawlee/issues/4031)) ([c44bb72](https://github.com/apify/crawlee/commit/c44bb729cbc95c61bea6e7a0ab6e47670c4eff93))
* **playwright:** track and drain in-flight rendering detections on teardown ([#4100](https://github.com/apify/crawlee/issues/4100)) ([8abbb5d](https://github.com/apify/crawlee/commit/8abbb5d413085a05e3db97235ee3f803dac6e26c))
* **playwright:** wire browser options through AdaptivePlaywrightCrawler ([#4088](https://github.com/apify/crawlee/issues/4088)) ([6cc2420](https://github.com/apify/crawlee/commit/6cc242028e660832009c1bebdfef473dee856ad6)), closes [#4064](https://github.com/apify/crawlee/issues/4064)
* Prevent browser-based crawling mode in AdaptivePlaywrightCrawler from swallowing logs ([#3803](https://github.com/apify/crawlee/issues/3803)) ([50293fe](https://github.com/apify/crawlee/commit/50293fe57a73d288a7c14fd188573f98e050d998)), closes [#3447](https://github.com/apify/crawlee/issues/3447)
* prevent iframe expansion failures in `parseWithCheerio` ([#4442](https://github.com/apify/crawlee/issues/4442)) ([446c689](https://github.com/apify/crawlee/commit/446c6898fdcce155c20964c4ef98972d5ec87c0c)), closes [apify/crawlee#3590](https://github.com/apify/crawlee/issues/3590) [#4436](https://github.com/apify/crawlee/issues/4436)
* rectify transformRequestFunction precedence rules ([#3372](https://github.com/apify/crawlee/issues/3372)) ([b663940](https://github.com/apify/crawlee/commit/b6639404d96b906010094d2cb5ebdd1e2ca08e0e))
* Run extendContext before navigation hooks ([#3908](https://github.com/apify/crawlee/issues/3908)) ([aeee91d](https://github.com/apify/crawlee/commit/aeee91d608558bc2a5ebc6fe7eb518967222f0ac)), closes [#3420](https://github.com/apify/crawlee/issues/3420)
* Track modifications to crawlingContext.request in adaptive crawler ([#4296](https://github.com/apify/crawlee/issues/4296)) ([6c336ab](https://github.com/apify/crawlee/commit/6c336ab5c827d2fe1407d26508d7a19c8a38b377))

### Features

* Accept custom extensions in the IStatistics interface ([#3982](https://github.com/apify/crawlee/issues/3982)) ([e00e8ce](https://github.com/apify/crawlee/commit/e00e8ce84fba55422e7314c95d561c4dd920f2ca)), closes [#3525](https://github.com/apify/crawlee/issues/3525)
* adaptive crawler result checks get request context, rejections feed the predictor ([#4272](https://github.com/apify/crawlee/issues/4272)) ([0289924](https://github.com/apify/crawlee/commit/02899241d570624a0ce0b77dbcb44b9d58a98ade)), closes [#4135](https://github.com/apify/crawlee/issues/4135)
* Add skipRequest context helper ([#4158](https://github.com/apify/crawlee/issues/4158)) ([69a2c07](https://github.com/apify/crawlee/commit/69a2c07cdf2d49ed75d1b27d3f6476b3f52f45f6))
* Add Symbol.asyncDispose to disposable services for DX ([#4032](https://github.com/apify/crawlee/issues/4032)) ([a7b2f1c](https://github.com/apify/crawlee/commit/a7b2f1c74b1d072ddf1a1576ca943e25cb98be35))
* add user data generics to browser navigation hooks ([#3970](https://github.com/apify/crawlee/issues/3970)) ([28e24b4](https://github.com/apify/crawlee/commit/28e24b4152ddac704f9bc9b253de25d3dbf838c8)), closes [#2063](https://github.com/apify/crawlee/issues/2063) [#2063](https://github.com/apify/crawlee/issues/2063)
* allow navigation hooks to override crawling context members ([#3672](https://github.com/apify/crawlee/issues/3672)) ([a54e308](https://github.com/apify/crawlee/commit/a54e3087f1fa7bb78723f2705511f0c8569bdf3e)), closes [#3660](https://github.com/apify/crawlee/issues/3660)
* **core:** pass Request to onSkippedRequest ([#3992](https://github.com/apify/crawlee/issues/3992)) ([d26a7f6](https://github.com/apify/crawlee/commit/d26a7f64abb583ecc5473e2c5b6caf57dadd47d2)), closes [#3867](https://github.com/apify/crawlee/issues/3867) [#3801](https://github.com/apify/crawlee/issues/3801)
* decouple log configuration from apifylog ([#3399](https://github.com/apify/crawlee/issues/3399)) ([b5bea97](https://github.com/apify/crawlee/commit/b5bea97a156b7a9d2df7fada40f7c7a4245e9e22))
* drop `useSessionPool` option, make `SessionPool` required in all crawlers ([#3478](https://github.com/apify/crawlee/issues/3478)) ([2e1e450](https://github.com/apify/crawlee/commit/2e1e450d1cfc6c0708cab92373fcc1de2109cccd)), closes [#3280](https://github.com/apify/crawlee/issues/3280)
* drop the `closeCookieModals` helpers ([#4073](https://github.com/apify/crawlee/issues/4073)) ([0369fed](https://github.com/apify/crawlee/commit/0369fed44c4b72cc833044aa81deb96295d3be50)), closes [#3987](https://github.com/apify/crawlee/issues/3987)
* Extend RecoverableState API to accommodate future adopters ([#4006](https://github.com/apify/crawlee/issues/4006)) ([0d88042](https://github.com/apify/crawlee/commit/0d880420c7b18fa3578b9e4c3c8edd5be0408c08)), closes [#3984](https://github.com/apify/crawlee/issues/3984)
* Finalize AdaptivePlaywrightCrawler ([#3907](https://github.com/apify/crawlee/issues/3907)) ([2b07f02](https://github.com/apify/crawlee/commit/2b07f0296a0a3f04d44598516e616ca93c1b11f9)), closes [#2798](https://github.com/apify/crawlee/issues/2798)
* infer router route map on the crawler & type request inputs ([#3748](https://github.com/apify/crawlee/issues/3748)) ([2070c10](https://github.com/apify/crawlee/commit/2070c102f7b103b0d77970b1955792ee1df4c103)), closes [#3747](https://github.com/apify/crawlee/issues/3747) [#3851](https://github.com/apify/crawlee/issues/3851) [#3082](https://github.com/apify/crawlee/issues/3082)
* redesign `Configuration` class for v4 ([#3484](https://github.com/apify/crawlee/issues/3484)) ([7b60610](https://github.com/apify/crawlee/commit/7b60610f30fb41475e85c4b0fc54f94c86d85819)), closes [#3080](https://github.com/apify/crawlee/issues/3080)
* redesign request timeouts and allow per-route overrides ([#3860](https://github.com/apify/crawlee/issues/3860)) ([f01b620](https://github.com/apify/crawlee/commit/f01b6203525552a49d12e6fe3d9d5eeb6a2e8a38)), closes [#2951](https://github.com/apify/crawlee/issues/2951) [#1485](https://github.com/apify/crawlee/issues/1485) [apify/apify-shared-js#669](https://github.com/apify/apify-shared-js/issues/669) [#1485](https://github.com/apify/crawlee/issues/1485) [#2951](https://github.com/apify/crawlee/issues/2951)
* simplify `enqueueLinks` interface ([#3533](https://github.com/apify/crawlee/issues/3533)) ([3adf3ae](https://github.com/apify/crawlee/commit/3adf3ae4f1d6d3c0447ec8728ccb75fd27e2ea1b)), closes [#3409](https://github.com/apify/crawlee/issues/3409)
* split `enqueueLinks` into `extractLinks` + `addRequests` ([#4010](https://github.com/apify/crawlee/issues/4010)) ([6bcd06e](https://github.com/apify/crawlee/commit/6bcd06e66845a1db9efde9cc107b29b6916a1056)), closes [#3081](https://github.com/apify/crawlee/issues/3081)
* Transactional storage access ([#3953](https://github.com/apify/crawlee/issues/3953)) ([bb6fc1d](https://github.com/apify/crawlee/commit/bb6fc1d2c6332e3529248e1be9e9392377072cce)), closes [#3796](https://github.com/apify/crawlee/issues/3796)
* unify querySelectorAll/querySelectorOne across crawlers ([#4271](https://github.com/apify/crawlee/issues/4271)) ([eaec7ae](https://github.com/apify/crawlee/commit/eaec7ae0b284b7920a581d13bc7f041d89fa9d1b))
* use native `Request` / `Response` interface ([#3163](https://github.com/apify/crawlee/issues/3163)) ([32caa0c](https://github.com/apify/crawlee/commit/32caa0cc9a64f3a5d0f4b3911d91e61bc69aaac4))
* **utils:** split exports into public and /internal entry points ([#3991](https://github.com/apify/crawlee/issues/3991)) ([6a94b86](https://github.com/apify/crawlee/commit/6a94b86a38bd15a06d3f894b65a5df2ae5206bfa)), closes [#3079](https://github.com/apify/crawlee/issues/3079)

### Performance Improvements

* import only cheerio/slim in cheerio/http crawlers and utils ([#4114](https://github.com/apify/crawlee/issues/4114)) ([6864be3](https://github.com/apify/crawlee/commit/6864be3a848206c2425aa869024f7e3b4362ffde))
* lazy-load `cheerio` in `playwright`/`puppeteer` `parseWithCheerio` ([#3968](https://github.com/apify/crawlee/issues/3968)) ([cdab1b1](https://github.com/apify/crawlee/commit/cdab1b175c95004ff8fcb0a3b67dccc767d145c1)), closes [#3836](https://github.com/apify/crawlee/issues/3836) [#3549](https://github.com/apify/crawlee/issues/3549)

### BREAKING CHANGES

* `additionalBlockedStatusCodes` parameter of `Session.retireOnBlockedStatusCodes` method is removed. Use the `blockedStatusCodes` crawler option instead.
* Accept a pre-configured Statistics instance in crawlers instead of an option bag ([#3966](https://github.com/apify/crawlee/issues/3966))
* Continue public API minimization ([#4036](https://github.com/apify/crawlee/issues/4036))
* Continued public surface minimization ([#4060](https://github.com/apify/crawlee/issues/4060))
* Extract service management from Configuration into ServiceLocator class ([#3325](https://github.com/apify/crawlee/issues/3325))
* Finalize transition to IRequestManager and IRequestLoader ([#3719](https://github.com/apify/crawlee/issues/3719))
* import only cheerio/slim in cheerio/http crawlers and utils ([#4114](https://github.com/apify/crawlee/issues/4114))
* Introduce IBrowserPool interface and utilize it in BrowserCrawler ([#3669](https://github.com/apify/crawlee/issues/3669))
* Introduce the `ContextPipeline` abstraction ([#3119](https://github.com/apify/crawlee/issues/3119))
* keep crawler vocabulary out of @crawlee/core's Request ([#4148](https://github.com/apify/crawlee/issues/4148))
* Make AutoscaledPool internal ([#3947](https://github.com/apify/crawlee/issues/3947))
* Overhaul the StorageClient interface ([#3570](https://github.com/apify/crawlee/issues/3570))
* Privatize unintentionally exposed internals ([#3893](https://github.com/apify/crawlee/issues/3893))
* Rename BasicCrawler.stats to statistics ([#4028](https://github.com/apify/crawlee/issues/4028))
* rename internal key-value store records ([#4487](https://github.com/apify/crawlee/issues/4487))
* replace `browserPoolOptions` with browser pool factories ([#4026](https://github.com/apify/crawlee/issues/4026))
* Split off ConcurrencySystem from AutoscaledPool ([#3917](https://github.com/apify/crawlee/issues/3917))
* The crawler following options are removed:

  - `handleRequestFunction` -> `requestHandler`
  - `handlePageFunction` -> `requestHandler`
  - `handleRequestTimeoutSecs` -> `requestHandlerTimeoutSecs`
  - `handleFailedRequestFunction` -> `failedRequestHandler`
* **core:** the crawler-only exports of `@crawlee/core` moved to
  `@crawlee/basic`.
* The project is now native ESM without a CJS alternative. This is fine since all supported node versions allow `require(esm)`.

  Also all the dependencies are updated to the latest versions, including cheerio v1.
* Transactional storage access ([#3953](https://github.com/apify/crawlee/issues/3953))
* unify `config` and `configuration` naming ([#3926](https://github.com/apify/crawlee/issues/3926))
* unify argument validation to zod ([#3935](https://github.com/apify/crawlee/issues/3935))
* use native `Request` / `Response` interface ([#3163](https://github.com/apify/crawlee/issues/3163))
* use native private class fields and remove underscore prefixes ([#3980](https://github.com/apify/crawlee/issues/3980))


## [3.18.3](https://github.com/apify/crawlee/compare/v3.18.2...v3.18.3) (2026-12-03)

### Bug Fixes

* prevent iframe expansion failures in `parseWithCheerio` ([#4444](https://github.com/apify/crawlee/issues/4444)) ([ce6be81](https://github.com/apify/crawlee/commit/ce6be81bebdcb3f54be3808e408a89121c6b077d)), closes [#4442](https://github.com/apify/crawlee/issues/4442) [apify/crawlee#3590](https://github.com/apify/crawlee/issues/3590)


## [3.18.2](https://github.com/apify/crawlee/compare/v3.18.1...v3.18.2) (2026-09-29)

**Note:** Version bump only for package @crawlee/playwright





## [3.18.1](https://github.com/apify/crawlee/compare/v3.18.0...v3.18.1) (2026-08-12)

### Bug Fixes

* **playwright:** update handleCloudflareChallenge for new Cloudflare challenge markup ([#4019](https://github.com/apify/crawlee/issues/4019)) ([379f629](https://github.com/apify/crawlee/commit/379f629b657c5457fa8cc0333df43b0d83d67464)), closes [#3717](https://github.com/apify/crawlee/issues/3717) [#3717](https://github.com/apify/crawlee/issues/3717)


# [3.18.0](https://github.com/apify/crawlee/compare/v3.17.0...v3.18.0) (2026-08-04)

### Bug Fixes

* allow any `clickOptions` in `enqueueLinksByClickingElements` ([#3823](https://github.com/apify/crawlee/issues/3823)) ([abcbfb1](https://github.com/apify/crawlee/commit/abcbfb158ab3edbb9e7e4c5c6f1d937dea9bb4dd))
* declare missing dependencies ([#3817](https://github.com/apify/crawlee/issues/3817)) ([5a9a661](https://github.com/apify/crawlee/commit/5a9a661401a3aa895738c79a8310d9cc18e28826))
* **playwright,puppeteer:** only intercept requests for non-GET methods or payloads ([#3819](https://github.com/apify/crawlee/issues/3819)) ([1942f1e](https://github.com/apify/crawlee/commit/1942f1ec827cb69953a95abae2086400498b32d8))
* **playwright:** silence transient errors in `enqueueLinksByClickingElements` ([#3732](https://github.com/apify/crawlee/issues/3732)) ([7b98cc3](https://github.com/apify/crawlee/commit/7b98cc350f8ef7bd56bda309b5aff5664dd6fed5)), closes [#3216](https://github.com/apify/crawlee/issues/3216)
* update handleCloudflareChallenge for new Cloudflare challenge markup ([#3717](https://github.com/apify/crawlee/issues/3717)) ([5baa8bd](https://github.com/apify/crawlee/commit/5baa8bdd7baba927871ed20859405e14312297b6)), closes [#3629](https://github.com/apify/crawlee/issues/3629) [apify/camoufox-js#283](https://github.com/apify/camoufox-js/issues/283) [#3629](https://github.com/apify/crawlee/issues/3629)

### Features

* opt-in schema validation of request userData per router label ([#3851](https://github.com/apify/crawlee/issues/3851)) ([c7347f9](https://github.com/apify/crawlee/commit/c7347f94f72980b7c424fb4fc7dc8f990f360d70)), closes [#3747](https://github.com/apify/crawlee/issues/3747) [#3748](https://github.com/apify/crawlee/issues/3748) [#3747](https://github.com/apify/crawlee/issues/3747) [#3082](https://github.com/apify/crawlee/issues/3082)
* type-safe router labels via per-label userData map ([#3747](https://github.com/apify/crawlee/issues/3747)) ([1124aca](https://github.com/apify/crawlee/commit/1124aca3c5eb527c097decd7263a6816c411369e)), closes [#3082](https://github.com/apify/crawlee/issues/3082)


# [3.17.0](https://github.com/apify/crawlee/compare/v3.16.0...v3.17.0) (2026-06-04)


### Bug Fixes

* Prevent accidental request dropping with `maxRequestsPerCrawl` ([#3531](https://github.com/apify/crawlee/issues/3531)) ([b23319b](https://github.com/apify/crawlee/commit/b23319bbe8c171541f17f343f718867e25bdb620))
* prevent iframe expansion failure on pages with Trusted Types CSP ([#3590](https://github.com/apify/crawlee/issues/3590)) ([c0b9b50](https://github.com/apify/crawlee/commit/c0b9b50518bab6e62c62125aeefba6b919046d63)), closes [#3588](https://github.com/apify/crawlee/issues/3588)


### Features

* **adaptive-crawler:** add shouldPropagateError callback to prevent browser fallback ([#3635](https://github.com/apify/crawlee/issues/3635)) ([d3a29d9](https://github.com/apify/crawlee/commit/d3a29d9623bfd3b9b75c496a1c48134532c824e5))
* expose Download objects on PlaywrightCrawlingContext ([#3596](https://github.com/apify/crawlee/issues/3596)) ([5dc1627](https://github.com/apify/crawlee/commit/5dc1627deccd3d04d12fefec99b0e119fb87cbe4)), closes [#3583](https://github.com/apify/crawlee/issues/3583)





# [3.16.0](https://github.com/apify/crawlee/compare/v3.15.3...v3.16.0) (2026-02-06)


### Bug Fixes

* **adaptive-crawler:** Fix persistence of rendering type detection results ([#3368](https://github.com/apify/crawlee/issues/3368)) ([4abca8b](https://github.com/apify/crawlee/commit/4abca8bacf0636961251b05359f92129f72b7a5c))


### Features

* Add a counter of in-flight rendering type detections ([#3355](https://github.com/apify/crawlee/issues/3355)) ([565fc34](https://github.com/apify/crawlee/commit/565fc346378b632df690d328ff45b755530cf368))
* make `handleCloudflareChallenge` more configurable ([#3247](https://github.com/apify/crawlee/issues/3247)) ([629daf8](https://github.com/apify/crawlee/commit/629daf84aa29aecb5b0326150b0e3fadece9e87a)), closes [#3127](https://github.com/apify/crawlee/issues/3127)


### Performance Improvements

* drop `tsbuildinfo` from published packages ([#3243](https://github.com/apify/crawlee/issues/3243)) ([3450f27](https://github.com/apify/crawlee/commit/3450f27880afb9e9d857a54d9212b54c397aed91)), closes [#3239](https://github.com/apify/crawlee/issues/3239)





## [3.15.3](https://github.com/apify/crawlee/compare/v3.15.2...v3.15.3) (2025-11-10)


### Bug Fixes

* use shared enqueue links wrapper in `AdaptivePlaywrightCrawler` ([#3188](https://github.com/apify/crawlee/issues/3188)) ([9569d19](https://github.com/apify/crawlee/commit/9569d191933325d93f6c66754274b63fd272fc59))





## [3.15.2](https://github.com/apify/crawlee/compare/v3.15.1...v3.15.2) (2025-10-23)

**Note:** Version bump only for package @crawlee/playwright





## [3.15.1](https://github.com/apify/crawlee/compare/v3.15.0...v3.15.1) (2025-09-26)

**Note:** Version bump only for package @crawlee/playwright





# [3.15.0](https://github.com/apify/crawlee/compare/v3.14.1...v3.15.0) (2025-09-17)

**Note:** Version bump only for package @crawlee/playwright





## [3.14.1](https://github.com/apify/crawlee/compare/v3.14.0...v3.14.1) (2025-08-05)

**Note:** Version bump only for package @crawlee/playwright





# [3.14.0](https://github.com/apify/crawlee/compare/v3.13.10...v3.14.0) (2025-07-25)


### Bug Fixes

* respect `exclude` option in `enqueueLinksByClickingElements` ([#3058](https://github.com/apify/crawlee/issues/3058)) ([013eb02](https://github.com/apify/crawlee/commit/013eb028b6ecf05f83f8790a4a6164b9c4873733))





## [3.13.10](https://github.com/apify/crawlee/compare/v3.13.9...v3.13.10) (2025-07-09)


### Bug Fixes

* call `onSkippedRequest` for `AdaptivePlaywrightCrawler.enqueueLinks` ([#3043](https://github.com/apify/crawlee/issues/3043)) ([fc23d34](https://github.com/apify/crawlee/commit/fc23d34ba7fa0daded253a0a958fe9b7bb32e5ca)), closes [#3026](https://github.com/apify/crawlee/issues/3026) [#3039](https://github.com/apify/crawlee/issues/3039)





## [3.13.9](https://github.com/apify/crawlee/compare/v3.13.8...v3.13.9) (2025-06-27)


### Bug Fixes

* Fix link filtering in enqueueLinks in AdaptivePlaywrightCrawler ([#3021](https://github.com/apify/crawlee/issues/3021)) ([8a3b6f8](https://github.com/apify/crawlee/commit/8a3b6f8847586eb3b0865fe93053468e1605399c)), closes [#2525](https://github.com/apify/crawlee/issues/2525)


### Features

* Report links skipped because of various filter conditions ([#3026](https://github.com/apify/crawlee/issues/3026)) ([5a867bc](https://github.com/apify/crawlee/commit/5a867bc28135803b55c765ec12e6fd04017ce53d)), closes [#3016](https://github.com/apify/crawlee/issues/3016)





## [3.13.8](https://github.com/apify/crawlee/compare/v3.13.7...v3.13.8) (2025-06-16)


### Bug Fixes

* Persist rendering type detection results in `AdaptivePlaywrightCrawler` ([#2987](https://github.com/apify/crawlee/issues/2987)) ([76431ba](https://github.com/apify/crawlee/commit/76431badf8a55892303d9b53fe23e029fad9cb18)), closes [#2899](https://github.com/apify/crawlee/issues/2899)





## [3.13.7](https://github.com/apify/crawlee/compare/v3.13.6...v3.13.7) (2025-06-06)

**Note:** Version bump only for package @crawlee/playwright





## [3.13.6](https://github.com/apify/crawlee/compare/v3.13.5...v3.13.6) (2025-06-05)


### Bug Fixes

* ensure `PlaywrightGotoOptions` won't result in `unknown` when playwright is not installed ([#2995](https://github.com/apify/crawlee/issues/2995)) ([93eba38](https://github.com/apify/crawlee/commit/93eba38b9cd88e543717f885b2c5644f63979bc9)), closes [#2994](https://github.com/apify/crawlee/issues/2994)
* extract only `body` from `iframe` elements ([#2986](https://github.com/apify/crawlee/issues/2986)) ([c36166e](https://github.com/apify/crawlee/commit/c36166e24887ca6de12f0c60ef010256fa830c31)), closes [#2979](https://github.com/apify/crawlee/issues/2979)





## [3.13.5](https://github.com/apify/crawlee/compare/v3.13.4...v3.13.5) (2025-05-20)


### Features

* Allow the AdaptivePlaywrightCrawler result comparator to signal an inconclusive result ([#2975](https://github.com/apify/crawlee/issues/2975)) ([7ba8906](https://github.com/apify/crawlee/commit/7ba8906158e2dbc474de1b1e89937562abe76877))





## [3.13.4](https://github.com/apify/crawlee/compare/v3.13.3...v3.13.4) (2025-05-14)

**Note:** Version bump only for package @crawlee/playwright





## [3.13.3](https://github.com/apify/crawlee/compare/v3.13.2...v3.13.3) (2025-05-05)


### Bug Fixes

* Fix useState behavior in adaptive crawler ([#2941](https://github.com/apify/crawlee/issues/2941)) ([5282381](https://github.com/apify/crawlee/commit/52823818bd66995c1512b433e6d82755c487cb58))





## [3.13.2](https://github.com/apify/crawlee/compare/v3.13.1...v3.13.2) (2025-04-08)

**Note:** Version bump only for package @crawlee/playwright





## [3.13.1](https://github.com/apify/crawlee/compare/v3.13.0...v3.13.1) (2025-04-07)

**Note:** Version bump only for package @crawlee/playwright





# [3.13.0](https://github.com/apify/crawlee/compare/v3.12.2...v3.13.0) (2025-03-04)


### Features

* **playwright:** add `handleCloudflareChallenge` helper ([#2865](https://github.com/apify/crawlee/issues/2865)) ([9a1725f](https://github.com/apify/crawlee/commit/9a1725f7b87fb70194fc31858500cb35639fb964))





## [3.12.2](https://github.com/apify/crawlee/compare/v3.12.1...v3.12.2) (2025-01-27)

**Note:** Version bump only for package @crawlee/playwright





## [3.12.1](https://github.com/apify/crawlee/compare/v3.12.0...v3.12.1) (2024-12-04)

**Note:** Version bump only for package @crawlee/playwright





# [3.12.0](https://github.com/apify/crawlee/compare/v3.11.5...v3.12.0) (2024-11-04)


### Bug Fixes

* ignore errors from iframe content extraction ([#2714](https://github.com/apify/crawlee/issues/2714)) ([627e5c2](https://github.com/apify/crawlee/commit/627e5c2fbadce63c7e631217cd0e735597c0ce08)), closes [#2708](https://github.com/apify/crawlee/issues/2708)





## [3.11.5](https://github.com/apify/crawlee/compare/v3.11.4...v3.11.5) (2024-10-04)


### Bug Fixes

* **core:** accept `UInt8Array` in `KVS.setValue()` ([#2682](https://github.com/apify/crawlee/issues/2682)) ([8ef0e60](https://github.com/apify/crawlee/commit/8ef0e60ca6fb2f4ec1b0d1aec6dcd53fcfb398b3))





## [3.11.4](https://github.com/apify/crawlee/compare/v3.11.3...v3.11.4) (2024-09-23)

**Note:** Version bump only for package @crawlee/playwright





## [3.11.3](https://github.com/apify/crawlee/compare/v3.11.2...v3.11.3) (2024-09-03)

**Note:** Version bump only for package @crawlee/playwright





## [3.11.2](https://github.com/apify/crawlee/compare/v3.11.1...v3.11.2) (2024-08-28)

**Note:** Version bump only for package @crawlee/playwright





## [3.11.1](https://github.com/apify/crawlee/compare/v3.11.0...v3.11.1) (2024-07-24)

**Note:** Version bump only for package @crawlee/playwright





# [3.11.0](https://github.com/apify/crawlee/compare/v3.10.5...v3.11.0) (2024-07-09)


### Features

* add `iframe` expansion to `parseWithCheerio` in browsers ([#2542](https://github.com/apify/crawlee/issues/2542)) ([328d085](https://github.com/apify/crawlee/commit/328d08598807782b3712bd543e394fe9a000a85d)), closes [#2507](https://github.com/apify/crawlee/issues/2507)
* add `ignoreIframes` opt-out from the Cheerio iframe expansion ([#2562](https://github.com/apify/crawlee/issues/2562)) ([474a8dc](https://github.com/apify/crawlee/commit/474a8dc06a567cde0651d385fdac9c350ddf4508))





## [3.10.5](https://github.com/apify/crawlee/compare/v3.10.4...v3.10.5) (2024-06-12)


### Bug Fixes

* allow creating new adaptive crawler instance without any parameters ([9b7f595](https://github.com/apify/crawlee/commit/9b7f595a2d70cab5c50e188581b21b0ef7e51780))
* fix detection of HTTP site when using the `useState` in adaptive crawler ([#2530](https://github.com/apify/crawlee/issues/2530)) ([7e195c1](https://github.com/apify/crawlee/commit/7e195c17cf1d9beae7f6f068fe505f1334a3a5b3))
* mark `context.request.loadedUrl` and `id` as required inside the request handler ([#2531](https://github.com/apify/crawlee/issues/2531)) ([2b54660](https://github.com/apify/crawlee/commit/2b546600691d84852a2f9ef42f273cecf818d66d))





## [3.10.4](https://github.com/apify/crawlee/compare/v3.10.3...v3.10.4) (2024-06-11)


### Bug Fixes

* **playwright:** allow passing new context options in `launchOptions` on type level ([0519d40](https://github.com/apify/crawlee/commit/0519d4099d257bbc40ed091c131a674ea5f8d731)), closes [#1849](https://github.com/apify/crawlee/issues/1849)





## [3.10.3](https://github.com/apify/crawlee/compare/v3.10.2...v3.10.3) (2024-06-07)


### Bug Fixes

* **adaptive-crawler:** log only once for the committed request handler execution ([#2524](https://github.com/apify/crawlee/issues/2524)) ([533bd3f](https://github.com/apify/crawlee/commit/533bd3f04671d54273f0861664d316269d08fbfb))
* respect implicit router when no `requestHandler` is provided in `AdaptiveCrawler` ([#2518](https://github.com/apify/crawlee/issues/2518)) ([31083aa](https://github.com/apify/crawlee/commit/31083aa27ddd51827f73c7ac4290379ec7a81283))


### Features

* add `waitForSelector` context helper + `parseWithCheerio` in adaptive crawler ([#2522](https://github.com/apify/crawlee/issues/2522)) ([6f88e73](https://github.com/apify/crawlee/commit/6f88e738d43ab4774dc4ef3f78775a5d88728e0d))





## [3.10.2](https://github.com/apify/crawlee/compare/v3.10.1...v3.10.2) (2024-06-03)

**Note:** Version bump only for package @crawlee/playwright





## [3.10.1](https://github.com/apify/crawlee/compare/v3.10.0...v3.10.1) (2024-05-23)

**Note:** Version bump only for package @crawlee/playwright





# [3.10.0](https://github.com/apify/crawlee/compare/v3.9.2...v3.10.0) (2024-05-16)


### Bug Fixes

* do not drop statistics on migration/resurrection/resume ([#2462](https://github.com/apify/crawlee/issues/2462)) ([8ce7dd4](https://github.com/apify/crawlee/commit/8ce7dd4ae6a3718dac95e784a53bd5661c827edc))





## [3.9.2](https://github.com/apify/crawlee/compare/v3.9.1...v3.9.2) (2024-04-17)

**Note:** Version bump only for package @crawlee/playwright





## [3.9.1](https://github.com/apify/crawlee/compare/v3.9.0...v3.9.1) (2024-04-11)

**Note:** Version bump only for package @crawlee/playwright





# [3.9.0](https://github.com/apify/crawlee/compare/v3.8.2...v3.9.0) (2024-04-10)


### Features

* `createAdaptivePlaywrightRouter` utility ([#2415](https://github.com/apify/crawlee/issues/2415)) ([cee4778](https://github.com/apify/crawlee/commit/cee477814e4901d025c5376205ad884c2fe08e0e)), closes [#2407](https://github.com/apify/crawlee/issues/2407)
* expand #shadow-root elements automatically in `parseWithCheerio` helper ([#2396](https://github.com/apify/crawlee/issues/2396)) ([a05b3a9](https://github.com/apify/crawlee/commit/a05b3a93a9b57926b353df0e79d846b5024c42ac))





## [3.8.2](https://github.com/apify/crawlee/compare/v3.8.1...v3.8.2) (2024-03-21)


### Features

* implement global storage access checking and use it to prevent unwanted side effects in adaptive crawler ([#2371](https://github.com/apify/crawlee/issues/2371)) ([fb3b7da](https://github.com/apify/crawlee/commit/fb3b7da402522ddff8c7394ac1253ba8aeac984c)), closes [#2364](https://github.com/apify/crawlee/issues/2364)





## [3.8.1](https://github.com/apify/crawlee/compare/v3.8.0...v3.8.1) (2024-02-22)

**Note:** Version bump only for package @crawlee/playwright





# [3.8.0](https://github.com/apify/crawlee/compare/v3.7.3...v3.8.0) (2024-02-21)


### Features

* adaptive playwright crawler ([#2316](https://github.com/apify/crawlee/issues/2316)) ([8e4218a](https://github.com/apify/crawlee/commit/8e4218ada03cf485751def46f8c465b2d2a825c7))





## [3.7.3](https://github.com/apify/crawlee/compare/v3.7.2...v3.7.3) (2024-01-30)

**Note:** Version bump only for package @crawlee/playwright





## [3.7.2](https://github.com/apify/crawlee/compare/v3.7.1...v3.7.2) (2024-01-09)

**Note:** Version bump only for package @crawlee/playwright





## [3.7.1](https://github.com/apify/crawlee/compare/v3.7.0...v3.7.1) (2024-01-02)

**Note:** Version bump only for package @crawlee/playwright





# [3.7.0](https://github.com/apify/crawlee/compare/v3.6.2...v3.7.0) (2023-12-21)

**Note:** Version bump only for package @crawlee/playwright





## [3.6.2](https://github.com/apify/crawlee/compare/v3.6.1...v3.6.2) (2023-11-26)

**Note:** Version bump only for package @crawlee/playwright





## [3.6.1](https://github.com/apify/crawlee/compare/v3.6.0...v3.6.1) (2023-11-15)


### Features

* **puppeteer:** enable `new` headless mode ([#1910](https://github.com/apify/crawlee/issues/1910)) ([7fc999c](https://github.com/apify/crawlee/commit/7fc999cf4658ca69b97f16d434444081998470f4))





# [3.6.0](https://github.com/apify/crawlee/compare/v3.5.8...v3.6.0) (2023-11-15)


### Bug Fixes

* add `skipNavigation` option to `enqueueLinks` ([#2153](https://github.com/apify/crawlee/issues/2153)) ([118515d](https://github.com/apify/crawlee/commit/118515d2ba534b99be2f23436f6abe41d66a8e07))





## [3.5.8](https://github.com/apify/crawlee/compare/v3.5.7...v3.5.8) (2023-10-17)

**Note:** Version bump only for package @crawlee/playwright





## [3.5.7](https://github.com/apify/crawlee/compare/v3.5.6...v3.5.7) (2023-10-05)

**Note:** Version bump only for package @crawlee/playwright





## [3.5.6](https://github.com/apify/crawlee/compare/v3.5.5...v3.5.6) (2023-10-04)

**Note:** Version bump only for package @crawlee/playwright





## [3.5.5](https://github.com/apify/crawlee/compare/v3.5.4...v3.5.5) (2023-10-02)


### Bug Fixes

* allow to use any version of puppeteer or playwright ([#2102](https://github.com/apify/crawlee/issues/2102)) ([0cafceb](https://github.com/apify/crawlee/commit/0cafceb2966d430dd1b2a1b619fe66da1c951f4c)), closes [#2101](https://github.com/apify/crawlee/issues/2101)


### Features

* Request Queue v2 ([#1975](https://github.com/apify/crawlee/issues/1975)) ([70a77ee](https://github.com/apify/crawlee/commit/70a77ee15f984e9ae67cd584fc58ace7e55346db)), closes [#1365](https://github.com/apify/crawlee/issues/1365)





## [3.5.4](https://github.com/apify/crawlee/compare/v3.5.3...v3.5.4) (2023-09-11)


### Bug Fixes

* various helpers opening KVS now respect Configuration ([#2071](https://github.com/apify/crawlee/issues/2071)) ([59dbb16](https://github.com/apify/crawlee/commit/59dbb164699774e5a6718e98d0a4e8f630f35323))





## [3.5.3](https://github.com/apify/crawlee/compare/v3.5.2...v3.5.3) (2023-08-31)


### Bug Fixes

* pin all internal dependencies ([#2041](https://github.com/apify/crawlee/issues/2041)) ([d6f2b17](https://github.com/apify/crawlee/commit/d6f2b172d4a6776137c7893ca798d5b4a9408e79)), closes [#2040](https://github.com/apify/crawlee/issues/2040)





## [3.5.2](https://github.com/apify/crawlee/compare/v3.5.1...v3.5.2) (2023-08-21)

**Note:** Version bump only for package @crawlee/playwright





## [3.5.1](https://github.com/apify/crawlee/compare/v3.5.0...v3.5.1) (2023-08-16)

**Note:** Version bump only for package @crawlee/playwright





# [3.5.0](https://github.com/apify/crawlee/compare/v3.4.2...v3.5.0) (2023-07-31)


### Features

* add `closeCookieModals` context helper for Playwright and Puppeteer ([#1927](https://github.com/apify/crawlee/issues/1927)) ([98d93bb](https://github.com/apify/crawlee/commit/98d93bb6713ec219baa83db2ad2cd1d7621a3339))
* **core:** use `RequestQueue.addBatchedRequests()` in `enqueueLinks` helper ([4d61ca9](https://github.com/apify/crawlee/commit/4d61ca934072f8bbb680c842d8b1c9a4452ee73a)), closes [#1995](https://github.com/apify/crawlee/issues/1995)





## [3.4.2](https://github.com/apify/crawlee/compare/v3.4.1...v3.4.2) (2023-07-19)

**Note:** Version bump only for package @crawlee/playwright





## [3.4.1](https://github.com/apify/crawlee/compare/v3.4.0...v3.4.1) (2023-07-13)

**Note:** Version bump only for package @crawlee/playwright





# [3.4.0](https://github.com/apify/crawlee/compare/v3.3.3...v3.4.0) (2023-06-12)


### Features

* infiniteScroll has maxScrollHeight limit ([#1945](https://github.com/apify/crawlee/issues/1945)) ([44997bb](https://github.com/apify/crawlee/commit/44997bba5bbf33ddb7dbac2f3e26d4bee60d4f47))





## [3.3.3](https://github.com/apify/crawlee/compare/v3.3.2...v3.3.3) (2023-05-31)

**Note:** Version bump only for package @crawlee/playwright





## [3.3.2](https://github.com/apify/crawlee/compare/v3.3.1...v3.3.2) (2023-05-11)


### Features

* **router:** allow inline router definition ([#1877](https://github.com/apify/crawlee/issues/1877)) ([2d241c9](https://github.com/apify/crawlee/commit/2d241c9f88964ebd41a181069c378b6b7b5bf262))





## [3.3.1](https://github.com/apify/crawlee/compare/v3.3.0...v3.3.1) (2023-04-11)


### Bug Fixes

* infiniteScroll() not working in Firefox ([#1826](https://github.com/apify/crawlee/issues/1826)) ([4286c5d](https://github.com/apify/crawlee/commit/4286c5d29b94aec3f4d3835bbf36b7fafcaec8f0)), closes [#1821](https://github.com/apify/crawlee/issues/1821)
* **jsdom:** delay closing of the window and add some polyfills ([2e81618](https://github.com/apify/crawlee/commit/2e81618afb5f3890495e3e5fcfa037eb3319edc9))





# [3.3.0](https://github.com/apify/crawlee/compare/v3.2.2...v3.3.0) (2023-03-09)

**Note:** Version bump only for package @crawlee/playwright





## [3.2.2](https://github.com/apify/crawlee/compare/v3.2.1...v3.2.2) (2023-02-08)

**Note:** Version bump only for package @crawlee/playwright





## [3.2.1](https://github.com/apify/crawlee/compare/v3.2.0...v3.2.1) (2023-02-07)

**Note:** Version bump only for package @crawlee/playwright





# [3.2.0](https://github.com/apify/crawlee/compare/v3.1.4...v3.2.0) (2023-02-07)


### Bug Fixes

* allow `userData` option in `enqueueLinksByClickingElements` ([#1749](https://github.com/apify/crawlee/issues/1749)) ([736f85d](https://github.com/apify/crawlee/commit/736f85d4a3b99a06d0f99f91e33e71976a9458a3)), closes [#1617](https://github.com/apify/crawlee/issues/1617)
* declare missing dependency on `tslib` ([27e96c8](https://github.com/apify/crawlee/commit/27e96c80c26e7fc31809a4b518d699573cb8c662)), closes [#1747](https://github.com/apify/crawlee/issues/1747)
* update playwright to 1.29.2 and make peer dep. less strict ([#1735](https://github.com/apify/crawlee/issues/1735)) ([c654fcd](https://github.com/apify/crawlee/commit/c654fcdea06fb203b7952ed97650190cc0e74394)), closes [#1723](https://github.com/apify/crawlee/issues/1723)


### Features

* add `forefront` option to all `enqueueLinks` variants ([#1760](https://github.com/apify/crawlee/issues/1760)) ([a01459d](https://github.com/apify/crawlee/commit/a01459dffb51162e676354f0aa4811a1d36affa9)), closes [#1483](https://github.com/apify/crawlee/issues/1483)





## [3.1.4](https://github.com/apify/crawlee/compare/v3.1.3...v3.1.4) (2022-12-14)

**Note:** Version bump only for package @crawlee/playwright





## [3.1.3](https://github.com/apify/crawlee/compare/v3.1.2...v3.1.3) (2022-12-07)

**Note:** Version bump only for package @crawlee/playwright





## 3.1.2 (2022-11-15)

**Note:** Version bump only for package @crawlee/playwright





## 3.1.1 (2022-11-07)

**Note:** Version bump only for package @crawlee/playwright





# 3.1.0 (2022-10-13)

**Note:** Version bump only for package @crawlee/playwright





## [3.0.4](https://github.com/apify/crawlee/compare/v3.0.3...v3.0.4) (2022-08-22)


### Features

* enable tab-as-a-container for Firefox ([#1456](https://github.com/apify/crawlee/issues/1456)) ([ae5ba4f](https://github.com/apify/crawlee/commit/ae5ba4f15fd6d14f444486234753ce1781c74cc8))
