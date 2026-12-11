# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

# [4.0.0](https://github.com/apify/crawlee/compare/v3.18.1...v4.0.0) (2026-12-03)

### Bug Fixes

* **basic:** forward `proxyUrl` from `sendRequest` to the HTTP client ([#4267](https://github.com/apify/crawlee/issues/4267)) ([60c131e](https://github.com/apify/crawlee/commit/60c131e61e6789eaa7b6264f57c616791be14523))
* clean-up cookie handling precedence rules ([#3517](https://github.com/apify/crawlee/issues/3517)) ([1783146](https://github.com/apify/crawlee/commit/1783146a20c659f3e2083f62793675a0d3a45466)), closes [#2744](https://github.com/apify/crawlee/issues/2744)
* **core:** make skipNavigation request bookkeeping proxy-safe ([#4099](https://github.com/apify/crawlee/issues/4099)) ([73ee995](https://github.com/apify/crawlee/commit/73ee99530e794b8ac4ba363f5956bba72874add3))
* declare own `CookieJar` types in `@crawlee/types` ([#3978](https://github.com/apify/crawlee/issues/3978)) ([dd7748d](https://github.com/apify/crawlee/commit/dd7748d649c4056cfdc8532dc8608999bd5c9a7b)), closes [#3945](https://github.com/apify/crawlee/issues/3945)
* Fix `skipNavigation` behavior in `HttpCrawler` subclasses ([#3381](https://github.com/apify/crawlee/issues/3381)) ([d9b5fe0](https://github.com/apify/crawlee/commit/d9b5fe08038a26abffd341cf9fe4490174d1059c)), closes [#3304](https://github.com/apify/crawlee/issues/3304)
* Fix ErrorHandler type ([#3881](https://github.com/apify/crawlee/issues/3881)) ([5098248](https://github.com/apify/crawlee/commit/50982482e9c39152432a08b7f6152aa0cac7f7fd)), closes [#3424](https://github.com/apify/crawlee/issues/3424)
* Fix file download hang ([#3411](https://github.com/apify/crawlee/issues/3411)) ([6b507b8](https://github.com/apify/crawlee/commit/6b507b8c10bfea47ce9fe3d3789dcdff739b04ef)), closes [#3325](https://github.com/apify/crawlee/issues/3325)
* **http-crawler:** forward the context proxy URL to the HTTP client ([#4152](https://github.com/apify/crawlee/issues/4152)) ([b4e6f21](https://github.com/apify/crawlee/commit/b4e6f2158b6f0d7f581fe3afc6eecedec64bcf0e)), closes [#3295](https://github.com/apify/crawlee/issues/3295) [#4140](https://github.com/apify/crawlee/issues/4140)
* **http:** release the connection when a post-navigation hook fails ([#4528](https://github.com/apify/crawlee/issues/4528)) ([2a7ca45](https://github.com/apify/crawlee/commit/2a7ca451008e6b6a46de45cba913211be79116a7))
* **http:** verify TLS certificates by default ([#4317](https://github.com/apify/crawlee/issues/4317)) ([5a889d2](https://github.com/apify/crawlee/commit/5a889d2733f0620f59353074cfcdd90c8dd141b0))
* keep FileDownload downloads from timing out at 30 s ([#4404](https://github.com/apify/crawlee/issues/4404)) ([08875f7](https://github.com/apify/crawlee/commit/08875f7cc0d78b0b19608d9efe388422ab2e2878)), closes [#4215](https://github.com/apify/crawlee/issues/4215)
* keep the impit client from timing out before the crawler's deadline ([#4215](https://github.com/apify/crawlee/issues/4215)) ([6655629](https://github.com/apify/crawlee/commit/6655629d7a65de59a80dcc610f56c37743970880)), closes [#4181](https://github.com/apify/crawlee/issues/4181)
* patch `GotScrapingHttpClient` header handling and proxies ([#3308](https://github.com/apify/crawlee/issues/3308)) ([57d1f43](https://github.com/apify/crawlee/commit/57d1f43e069584cfa8ce81bf79cee5649bd730a1)), closes [#2917](https://github.com/apify/crawlee/issues/2917)
* read content encoding hints from `<meta>` tags ([#3780](https://github.com/apify/crawlee/issues/3780)) ([1dc8812](https://github.com/apify/crawlee/commit/1dc8812a4abd7f07c8a7e899cbbb08c2de971d13)), closes [#2317](https://github.com/apify/crawlee/issues/2317)
* Run extendContext before navigation hooks ([#3908](https://github.com/apify/crawlee/issues/3908)) ([aeee91d](https://github.com/apify/crawlee/commit/aeee91d608558bc2a5ebc6fe7eb518967222f0ac)), closes [#3420](https://github.com/apify/crawlee/issues/3420)

### Features

* `fetch` API for custom http clients ([#3326](https://github.com/apify/crawlee/issues/3326)) ([e44f7f3](https://github.com/apify/crawlee/commit/e44f7f3c025e1fc2f2954e33b6b4d5ae74bd4ce7)), closes [#3071](https://github.com/apify/crawlee/issues/3071) [#3314](https://github.com/apify/crawlee/issues/3314)
* Accept custom extensions in the IStatistics interface ([#3982](https://github.com/apify/crawlee/issues/3982)) ([e00e8ce](https://github.com/apify/crawlee/commit/e00e8ce84fba55422e7314c95d561c4dd920f2ca)), closes [#3525](https://github.com/apify/crawlee/issues/3525)
* add `AbortSignal` and rename `timeout` → `timeoutMillis` in `SendRequestOptions` ([#3457](https://github.com/apify/crawlee/issues/3457)) ([c3e5697](https://github.com/apify/crawlee/commit/c3e56970a601d791d0c8b2199dc510527834d84b))
* add user data generics to browser navigation hooks ([#3970](https://github.com/apify/crawlee/issues/3970)) ([28e24b4](https://github.com/apify/crawlee/commit/28e24b4152ddac704f9bc9b253de25d3dbf838c8)), closes [#2063](https://github.com/apify/crawlee/issues/2063) [#2063](https://github.com/apify/crawlee/issues/2063)
* allow navigation hooks to override crawling context members ([#3672](https://github.com/apify/crawlee/issues/3672)) ([a54e308](https://github.com/apify/crawlee/commit/a54e3087f1fa7bb78723f2705511f0c8569bdf3e)), closes [#3660](https://github.com/apify/crawlee/issues/3660)
* drop `gotOptions` params from the public interface ([#3300](https://github.com/apify/crawlee/issues/3300)) ([f57ff3d](https://github.com/apify/crawlee/commit/f57ff3dd2eb61546f0631fed0fd25ef5804151f0)), closes [#3275](https://github.com/apify/crawlee/issues/3275)
* drop `useSessionPool` option, make `SessionPool` required in all crawlers ([#3478](https://github.com/apify/crawlee/issues/3478)) ([2e1e450](https://github.com/apify/crawlee/commit/2e1e450d1cfc6c0708cab92373fcc1de2109cccd)), closes [#3280](https://github.com/apify/crawlee/issues/3280)
* export `SessionPool` interface, minimize `ISession`, allow custom implementations ([#3644](https://github.com/apify/crawlee/issues/3644)) ([dcf8d6b](https://github.com/apify/crawlee/commit/dcf8d6bcb62fdb7a018f14209df6b39b0ec5ef18))
* **http:** add an ignoreTlsErrors option to FileDownload ([#4362](https://github.com/apify/crawlee/issues/4362)) ([1fa8d39](https://github.com/apify/crawlee/commit/1fa8d39dcd8b5974ee0986780141f6e12d3e7a99)), closes [#4240](https://github.com/apify/crawlee/issues/4240)
* **http:** add DomCrawler with a pluggable DOM parser ([#4104](https://github.com/apify/crawlee/issues/4104)) ([3f6f7bb](https://github.com/apify/crawlee/commit/3f6f7bb94228b2214b0acca29446169d8f0d835b)), closes [#3072](https://github.com/apify/crawlee/issues/3072)
* implement per-domain request throttling (ThrottlingRequestManager) ([#3741](https://github.com/apify/crawlee/issues/3741)) ([7bca635](https://github.com/apify/crawlee/commit/7bca6357956567bd632d9620c6caab462c3f43cd))
* infer router route map on the crawler & type request inputs ([#3748](https://github.com/apify/crawlee/issues/3748)) ([2070c10](https://github.com/apify/crawlee/commit/2070c102f7b103b0d77970b1955792ee1df4c103)), closes [#3747](https://github.com/apify/crawlee/issues/3747) [#3851](https://github.com/apify/crawlee/issues/3851) [#3082](https://github.com/apify/crawlee/issues/3082)
* make `cheerio` and `proxy-chain` imports dynamic ([#3836](https://github.com/apify/crawlee/issues/3836)) ([fcca6fe](https://github.com/apify/crawlee/commit/fcca6fee894b92735242a817d07126c2842dae79))
* redesign request timeouts and allow per-route overrides ([#3860](https://github.com/apify/crawlee/issues/3860)) ([f01b620](https://github.com/apify/crawlee/commit/f01b6203525552a49d12e6fe3d9d5eeb6a2e8a38)), closes [#2951](https://github.com/apify/crawlee/issues/2951) [#1485](https://github.com/apify/crawlee/issues/1485) [apify/apify-shared-js#669](https://github.com/apify/apify-shared-js/issues/669) [#1485](https://github.com/apify/crawlee/issues/1485) [#2951](https://github.com/apify/crawlee/issues/2951)
* rename `persistCookiesPerSession` to `saveResponseCookies`, various fixes ([#3606](https://github.com/apify/crawlee/issues/3606)) ([337b54a](https://github.com/apify/crawlee/commit/337b54a75741a1b3974d269509c8311fb13ee6be))
* replace `got`-specific `HttpRequest` with native `Request` interfaces ([#3295](https://github.com/apify/crawlee/issues/3295)) ([55b4983](https://github.com/apify/crawlee/commit/55b4983cff9f68b5b76a70b4ce0906c179a6e064)), closes [#3275](https://github.com/apify/crawlee/issues/3275) [#3071](https://github.com/apify/crawlee/issues/3071)
* store `ProxyInfo` inside `Session` instances ([#3199](https://github.com/apify/crawlee/issues/3199)) ([14ed530](https://github.com/apify/crawlee/commit/14ed530b3cec246116620780a9e48316a458dc37)), closes [#3198](https://github.com/apify/crawlee/issues/3198)
* unify querySelectorAll/querySelectorOne across crawlers ([#4271](https://github.com/apify/crawlee/issues/4271)) ([eaec7ae](https://github.com/apify/crawlee/commit/eaec7ae0b284b7920a581d13bc7f041d89fa9d1b))
* use native `Request` / `Response` interface ([#3163](https://github.com/apify/crawlee/issues/3163)) ([32caa0c](https://github.com/apify/crawlee/commit/32caa0cc9a64f3a5d0f4b3911d91e61bc69aaac4))
* **utils:** split exports into public and /internal entry points ([#3991](https://github.com/apify/crawlee/issues/3991)) ([6a94b86](https://github.com/apify/crawlee/commit/6a94b86a38bd15a06d3f894b65a5df2ae5206bfa)), closes [#3079](https://github.com/apify/crawlee/issues/3079)

### Performance Improvements

* import only cheerio/slim in cheerio/http crawlers and utils ([#4114](https://github.com/apify/crawlee/issues/4114)) ([6864be3](https://github.com/apify/crawlee/commit/6864be3a848206c2425aa869024f7e3b4362ffde))

### BREAKING CHANGES

* Continue public API minimization ([#4036](https://github.com/apify/crawlee/issues/4036))
* Continued public surface minimization ([#4060](https://github.com/apify/crawlee/issues/4060))
* Extract service management from Configuration into ServiceLocator class ([#3325](https://github.com/apify/crawlee/issues/3325))
* Finalize transition to IRequestManager and IRequestLoader ([#3719](https://github.com/apify/crawlee/issues/3719))
* import only cheerio/slim in cheerio/http crawlers and utils ([#4114](https://github.com/apify/crawlee/issues/4114))
* Introduce the `ContextPipeline` abstraction ([#3119](https://github.com/apify/crawlee/issues/3119))
* keep crawler vocabulary out of @crawlee/core's Request ([#4148](https://github.com/apify/crawlee/issues/4148))
* Make AutoscaledPool internal ([#3947](https://github.com/apify/crawlee/issues/3947))
* Overhaul the StorageClient interface ([#3570](https://github.com/apify/crawlee/issues/3570))
* Privatize unintentionally exposed internals ([#3893](https://github.com/apify/crawlee/issues/3893))
* Rename BasicCrawler.stats to statistics ([#4028](https://github.com/apify/crawlee/issues/4028))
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
* unify argument validation to zod ([#3935](https://github.com/apify/crawlee/issues/3935))
* use native `Request` / `Response` interface ([#3163](https://github.com/apify/crawlee/issues/3163))
* use native private class fields and remove underscore prefixes ([#3980](https://github.com/apify/crawlee/issues/3980))
* **http:** verify TLS certificates by default ([#4317](https://github.com/apify/crawlee/issues/4317))


## [3.18.3](https://github.com/apify/crawlee/compare/v3.18.2...v3.18.3) (2026-12-03)

### Bug Fixes

* **http:** release the connection when a post-navigation hook fails ([#4529](https://github.com/apify/crawlee/issues/4529)) ([51bff41](https://github.com/apify/crawlee/commit/51bff415cc9be0771035e2aef4dd4589df380c4a)), closes [#4528](https://github.com/apify/crawlee/issues/4528)


## [3.18.2](https://github.com/apify/crawlee/compare/v3.18.1...v3.18.2) (2026-09-29)

**Note:** Version bump only for package @crawlee/http





## [3.18.1](https://github.com/apify/crawlee/compare/v3.18.0...v3.18.1) (2026-08-12)

**Note:** Version bump only for package @crawlee/http





# [3.18.0](https://github.com/apify/crawlee/compare/v3.17.0...v3.18.0) (2026-08-04)

### Bug Fixes

* declare missing dependencies ([#3817](https://github.com/apify/crawlee/issues/3817)) ([5a9a661](https://github.com/apify/crawlee/commit/5a9a661401a3aa895738c79a8310d9cc18e28826))

### Features

* opt-in schema validation of request userData per router label ([#3851](https://github.com/apify/crawlee/issues/3851)) ([c7347f9](https://github.com/apify/crawlee/commit/c7347f94f72980b7c424fb4fc7dc8f990f360d70)), closes [#3747](https://github.com/apify/crawlee/issues/3747) [#3748](https://github.com/apify/crawlee/issues/3748) [#3747](https://github.com/apify/crawlee/issues/3747) [#3082](https://github.com/apify/crawlee/issues/3082)
* type-safe router labels via per-label userData map ([#3747](https://github.com/apify/crawlee/issues/3747)) ([1124aca](https://github.com/apify/crawlee/commit/1124aca3c5eb527c097decd7263a6816c411369e)), closes [#3082](https://github.com/apify/crawlee/issues/3082)


# [3.17.0](https://github.com/apify/crawlee/compare/v3.16.0...v3.17.0) (2026-06-04)


### Features

* add abortDownload context helper to FileDownload ([#3528](https://github.com/apify/crawlee/issues/3528)) ([3b3d8f6](https://github.com/apify/crawlee/commit/3b3d8f685b079dea6594758a5897ba2a3181c3ac))





# [3.16.0](https://github.com/apify/crawlee/compare/v3.15.3...v3.16.0) (2026-02-06)


### Performance Improvements

* drop `tsbuildinfo` from published packages ([#3243](https://github.com/apify/crawlee/issues/3243)) ([3450f27](https://github.com/apify/crawlee/commit/3450f27880afb9e9d857a54d9212b54c397aed91)), closes [#3239](https://github.com/apify/crawlee/issues/3239)





## [3.15.3](https://github.com/apify/crawlee/compare/v3.15.2...v3.15.3) (2025-11-10)

**Note:** Version bump only for package @crawlee/http





## [3.15.2](https://github.com/apify/crawlee/compare/v3.15.1...v3.15.2) (2025-10-23)

**Note:** Version bump only for package @crawlee/http





## [3.15.1](https://github.com/apify/crawlee/compare/v3.15.0...v3.15.1) (2025-09-26)

**Note:** Version bump only for package @crawlee/http





# [3.15.0](https://github.com/apify/crawlee/compare/v3.14.1...v3.15.0) (2025-09-17)

**Note:** Version bump only for package @crawlee/http





## [3.14.1](https://github.com/apify/crawlee/compare/v3.14.0...v3.14.1) (2025-08-05)

**Note:** Version bump only for package @crawlee/http





# [3.14.0](https://github.com/apify/crawlee/compare/v3.13.10...v3.14.0) (2025-07-25)


### Bug Fixes

* retry on blocked status codes in `HttpCrawler` ([#3060](https://github.com/apify/crawlee/issues/3060)) ([b5fcd79](https://github.com/apify/crawlee/commit/b5fcd79324ed61c6591fbdc9ffba67b35dc54fde)), closes [/github.com/apify/crawlee/blob/f68d2a95d67cc6230122dc1a5226c57ca23d0ae7/packages/browser-crawler/src/internals/browser-crawler.ts#L481-L486](https://github.com//github.com/apify/crawlee/blob/f68d2a95d67cc6230122dc1a5226c57ca23d0ae7/packages/browser-crawler/src/internals/browser-crawler.ts/issues/L481-L486) [#3029](https://github.com/apify/crawlee/issues/3029)





## [3.13.10](https://github.com/apify/crawlee/compare/v3.13.9...v3.13.10) (2025-07-09)

**Note:** Version bump only for package @crawlee/http





## [3.13.9](https://github.com/apify/crawlee/compare/v3.13.8...v3.13.9) (2025-06-27)


### Features

* Report links skipped because of various filter conditions ([#3026](https://github.com/apify/crawlee/issues/3026)) ([5a867bc](https://github.com/apify/crawlee/commit/5a867bc28135803b55c765ec12e6fd04017ce53d)), closes [#3016](https://github.com/apify/crawlee/issues/3016)





## [3.13.8](https://github.com/apify/crawlee/compare/v3.13.7...v3.13.8) (2025-06-16)

**Note:** Version bump only for package @crawlee/http





## [3.13.7](https://github.com/apify/crawlee/compare/v3.13.6...v3.13.7) (2025-06-06)

**Note:** Version bump only for package @crawlee/http





## [3.13.6](https://github.com/apify/crawlee/compare/v3.13.5...v3.13.6) (2025-06-05)


### Bug Fixes

* enable full cookie support for `ImpitHttpClient` ([#2991](https://github.com/apify/crawlee/issues/2991)) ([120f0a7](https://github.com/apify/crawlee/commit/120f0a7968670eaab14d217e12c09b4dba216d7d))





## [3.13.5](https://github.com/apify/crawlee/compare/v3.13.4...v3.13.5) (2025-05-20)


### Features

* add `MinimumSpeedStream` and `ByteCounterStream` helpers ([#2970](https://github.com/apify/crawlee/issues/2970)) ([921c4ee](https://github.com/apify/crawlee/commit/921c4ee3401bd41b8a197b955474bc297152e58b))





## [3.13.4](https://github.com/apify/crawlee/compare/v3.13.3...v3.13.4) (2025-05-14)

**Note:** Version bump only for package @crawlee/http





## [3.13.3](https://github.com/apify/crawlee/compare/v3.13.2...v3.13.3) (2025-05-05)


### Features

* pass `response` to `FileDownload.streamHandler` ([#2930](https://github.com/apify/crawlee/issues/2930)) ([008c4c7](https://github.com/apify/crawlee/commit/008c4c7d879195a492bbbdb9dcda23acad4d51e1))





## [3.13.2](https://github.com/apify/crawlee/compare/v3.13.1...v3.13.2) (2025-04-08)

**Note:** Version bump only for package @crawlee/http





## [3.13.1](https://github.com/apify/crawlee/compare/v3.13.0...v3.13.1) (2025-04-07)


### Bug Fixes

* treat `406` as other `4xx` status codes in `HttpCrawler` ([#2907](https://github.com/apify/crawlee/issues/2907)) ([b0e6f6d](https://github.com/apify/crawlee/commit/b0e6f6d3fc4455de467baf666e0f67f8738cc57f)), closes [#2892](https://github.com/apify/crawlee/issues/2892)


### Features

* add `respectRobotsTxtFile` crawler option ([#2910](https://github.com/apify/crawlee/issues/2910)) ([0eabed1](https://github.com/apify/crawlee/commit/0eabed1f13070d902c2c67b340621830a7f64464))





# [3.13.0](https://github.com/apify/crawlee/compare/v3.12.2...v3.13.0) (2025-03-04)

**Note:** Version bump only for package @crawlee/http





## [3.12.2](https://github.com/apify/crawlee/compare/v3.12.1...v3.12.2) (2025-01-27)

**Note:** Version bump only for package @crawlee/http





## [3.12.1](https://github.com/apify/crawlee/compare/v3.12.0...v3.12.1) (2024-12-04)

**Note:** Version bump only for package @crawlee/http





# [3.12.0](https://github.com/apify/crawlee/compare/v3.11.5...v3.12.0) (2024-11-04)


### Features

* allow using other HTTP clients ([#2661](https://github.com/apify/crawlee/issues/2661)) ([568c655](https://github.com/apify/crawlee/commit/568c6556d79ce91654c8a715d1d1729d7d6ed8ef)), closes [#2659](https://github.com/apify/crawlee/issues/2659)





## [3.11.5](https://github.com/apify/crawlee/compare/v3.11.4...v3.11.5) (2024-10-04)


### Bug Fixes

* **http-crawler:** avoid crashing when gotOptions.cache is on ([#2686](https://github.com/apify/crawlee/issues/2686)) ([1106d3a](https://github.com/apify/crawlee/commit/1106d3aeccd9d1aca8b2630d720d3ea6a1c955f6))





## [3.11.4](https://github.com/apify/crawlee/compare/v3.11.3...v3.11.4) (2024-09-23)

**Note:** Version bump only for package @crawlee/http





## [3.11.3](https://github.com/apify/crawlee/compare/v3.11.2...v3.11.3) (2024-09-03)

**Note:** Version bump only for package @crawlee/http





## [3.11.2](https://github.com/apify/crawlee/compare/v3.11.1...v3.11.2) (2024-08-28)

**Note:** Version bump only for package @crawlee/http





## [3.11.1](https://github.com/apify/crawlee/compare/v3.11.0...v3.11.1) (2024-07-24)

**Note:** Version bump only for package @crawlee/http





# [3.11.0](https://github.com/apify/crawlee/compare/v3.10.5...v3.11.0) (2024-07-09)

**Note:** Version bump only for package @crawlee/http





## [3.10.5](https://github.com/apify/crawlee/compare/v3.10.4...v3.10.5) (2024-06-12)


### Bug Fixes

* mark `context.request.loadedUrl` and `id` as required inside the request handler ([#2531](https://github.com/apify/crawlee/issues/2531)) ([2b54660](https://github.com/apify/crawlee/commit/2b546600691d84852a2f9ef42f273cecf818d66d))





## [3.10.4](https://github.com/apify/crawlee/compare/v3.10.3...v3.10.4) (2024-06-11)


### Bug Fixes

* make `crawler.log` publicly accessible ([#2526](https://github.com/apify/crawlee/issues/2526)) ([3e9e665](https://github.com/apify/crawlee/commit/3e9e6652c0b5e4d0c2707985abbad7d80336b9af))





## [3.10.3](https://github.com/apify/crawlee/compare/v3.10.2...v3.10.3) (2024-06-07)


### Features

* add `waitForSelector` context helper + `parseWithCheerio` in adaptive crawler ([#2522](https://github.com/apify/crawlee/issues/2522)) ([6f88e73](https://github.com/apify/crawlee/commit/6f88e738d43ab4774dc4ef3f78775a5d88728e0d))





## [3.10.2](https://github.com/apify/crawlee/compare/v3.10.1...v3.10.2) (2024-06-03)

**Note:** Version bump only for package @crawlee/http





## [3.10.1](https://github.com/apify/crawlee/compare/v3.10.0...v3.10.1) (2024-05-23)

**Note:** Version bump only for package @crawlee/http





# [3.10.0](https://github.com/apify/crawlee/compare/v3.9.2...v3.10.0) (2024-05-16)


### Features

* add `FileDownload` "crawler" ([#2435](https://github.com/apify/crawlee/issues/2435)) ([d73756b](https://github.com/apify/crawlee/commit/d73756bb225d9ed8f58cf0a3b2e0ce96f6188863))





## [3.9.2](https://github.com/apify/crawlee/compare/v3.9.1...v3.9.2) (2024-04-17)

**Note:** Version bump only for package @crawlee/http





## [3.9.1](https://github.com/apify/crawlee/compare/v3.9.0...v3.9.1) (2024-04-11)

**Note:** Version bump only for package @crawlee/http





# [3.9.0](https://github.com/apify/crawlee/compare/v3.8.2...v3.9.0) (2024-04-10)


### Features

* `tieredProxyUrls` for ProxyConfiguration ([#2348](https://github.com/apify/crawlee/issues/2348)) ([5408c7f](https://github.com/apify/crawlee/commit/5408c7f60a5bf4dbdba92f2d7440e0946b94ea6e))





## [3.8.2](https://github.com/apify/crawlee/compare/v3.8.1...v3.8.2) (2024-03-21)

**Note:** Version bump only for package @crawlee/http





## [3.8.1](https://github.com/apify/crawlee/compare/v3.8.0...v3.8.1) (2024-02-22)

**Note:** Version bump only for package @crawlee/http





# [3.8.0](https://github.com/apify/crawlee/compare/v3.7.3...v3.8.0) (2024-02-21)

**Note:** Version bump only for package @crawlee/http





## [3.7.3](https://github.com/apify/crawlee/compare/v3.7.2...v3.7.3) (2024-01-30)

**Note:** Version bump only for package @crawlee/http





## [3.7.2](https://github.com/apify/crawlee/compare/v3.7.1...v3.7.2) (2024-01-09)

**Note:** Version bump only for package @crawlee/http





## [3.7.1](https://github.com/apify/crawlee/compare/v3.7.0...v3.7.1) (2024-01-02)

**Note:** Version bump only for package @crawlee/http





# [3.7.0](https://github.com/apify/crawlee/compare/v3.6.2...v3.7.0) (2023-12-21)


### Features

* check enqueue link strategy post redirect ([#2238](https://github.com/apify/crawlee/issues/2238)) ([3c5f9d6](https://github.com/apify/crawlee/commit/3c5f9d6056158e042e12d75b2b1b21ef6c32e618)), closes [#2173](https://github.com/apify/crawlee/issues/2173)
* log cause with `retryOnBlocked` ([#2252](https://github.com/apify/crawlee/issues/2252)) ([e19a773](https://github.com/apify/crawlee/commit/e19a773693cfc5e65c1e2321bfc8b73c9844ea8b)), closes [#2249](https://github.com/apify/crawlee/issues/2249)





## [3.6.2](https://github.com/apify/crawlee/compare/v3.6.1...v3.6.2) (2023-11-26)

**Note:** Version bump only for package @crawlee/http





## [3.6.1](https://github.com/apify/crawlee/compare/v3.6.0...v3.6.1) (2023-11-15)

**Note:** Version bump only for package @crawlee/http





# [3.6.0](https://github.com/apify/crawlee/compare/v3.5.8...v3.6.0) (2023-11-15)


### Bug Fixes

* retry incorrect Content-Type when response has blocked status code ([#2176](https://github.com/apify/crawlee/issues/2176)) ([b54fb8b](https://github.com/apify/crawlee/commit/b54fb8bb7bc3575195ee676d21e5feb8f898ef47)), closes [#1994](https://github.com/apify/crawlee/issues/1994)


### Features

* got-scraping v4 ([#2110](https://github.com/apify/crawlee/issues/2110)) ([2f05ed2](https://github.com/apify/crawlee/commit/2f05ed22b203f688095300400bb0e6d03a03283c))





## [3.5.8](https://github.com/apify/crawlee/compare/v3.5.7...v3.5.8) (2023-10-17)

**Note:** Version bump only for package @crawlee/http





## [3.5.7](https://github.com/apify/crawlee/compare/v3.5.6...v3.5.7) (2023-10-05)

**Note:** Version bump only for package @crawlee/http





## [3.5.6](https://github.com/apify/crawlee/compare/v3.5.5...v3.5.6) (2023-10-04)

**Note:** Version bump only for package @crawlee/http





## [3.5.5](https://github.com/apify/crawlee/compare/v3.5.4...v3.5.5) (2023-10-02)

**Note:** Version bump only for package @crawlee/http





## [3.5.4](https://github.com/apify/crawlee/compare/v3.5.3...v3.5.4) (2023-09-11)

**Note:** Version bump only for package @crawlee/http





## [3.5.3](https://github.com/apify/crawlee/compare/v3.5.2...v3.5.3) (2023-08-31)


### Bug Fixes

* pin all internal dependencies ([#2041](https://github.com/apify/crawlee/issues/2041)) ([d6f2b17](https://github.com/apify/crawlee/commit/d6f2b172d4a6776137c7893ca798d5b4a9408e79)), closes [#2040](https://github.com/apify/crawlee/issues/2040)





## [3.5.2](https://github.com/apify/crawlee/compare/v3.5.1...v3.5.2) (2023-08-21)


### Bug Fixes

* support `DELETE` requests in `HttpCrawler` ([#2039](https://github.com/apify/crawlee/issues/2039)) ([7ea5c41](https://github.com/apify/crawlee/commit/7ea5c4185b169ec933dcd8df2e85824a7e452913)), closes [#1658](https://github.com/apify/crawlee/issues/1658)


### Features

* Add options for custom HTTP error status codes ([#2035](https://github.com/apify/crawlee/issues/2035)) ([b50ef1a](https://github.com/apify/crawlee/commit/b50ef1ad51d6d7c7a71e7f40efdb2b1ef0f09291)), closes [#1711](https://github.com/apify/crawlee/issues/1711)





## [3.5.1](https://github.com/apify/crawlee/compare/v3.5.0...v3.5.1) (2023-08-16)


### Bug Fixes

* log original error message on session rotation ([#2022](https://github.com/apify/crawlee/issues/2022)) ([8a11ffb](https://github.com/apify/crawlee/commit/8a11ffbdaef6b2fe8603aac570c3038f84c2f203))





# [3.5.0](https://github.com/apify/crawlee/compare/v3.4.2...v3.5.0) (2023-07-31)


### Features

* retire session on proxy error ([#2002](https://github.com/apify/crawlee/issues/2002)) ([8c0928b](https://github.com/apify/crawlee/commit/8c0928b24ceabefc454f8114ac30a27023709010)), closes [#1912](https://github.com/apify/crawlee/issues/1912)





## [3.4.2](https://github.com/apify/crawlee/compare/v3.4.1...v3.4.2) (2023-07-19)


### Features

* retryOnBlocked detects blocked webpage ([#1956](https://github.com/apify/crawlee/issues/1956)) ([766fa9b](https://github.com/apify/crawlee/commit/766fa9b88029e9243a7427075384c1abe85c70c8))





## [3.4.1](https://github.com/apify/crawlee/compare/v3.4.0...v3.4.1) (2023-07-13)


### Bug Fixes

* **http-crawler:** replace `IncomingMessage` with `PlainResponse` for context's `response` ([#1973](https://github.com/apify/crawlee/issues/1973)) ([2a1cc7f](https://github.com/apify/crawlee/commit/2a1cc7f4f87f0b1c657759076a236a8f8d9b76ba)), closes [#1964](https://github.com/apify/crawlee/issues/1964)





# [3.4.0](https://github.com/apify/crawlee/compare/v3.3.3...v3.4.0) (2023-06-12)

**Note:** Version bump only for package @crawlee/http





## [3.3.3](https://github.com/apify/crawlee/compare/v3.3.2...v3.3.3) (2023-05-31)

**Note:** Version bump only for package @crawlee/http





## [3.3.2](https://github.com/apify/crawlee/compare/v3.3.1...v3.3.2) (2023-05-11)


### Features

* **HttpCrawler:** add `parseWithCheerio` helper to `HttpCrawler` ([#1906](https://github.com/apify/crawlee/issues/1906)) ([ff5f76f](https://github.com/apify/crawlee/commit/ff5f76f9336c47c555c28038cdc72dc650bb5065))
* **router:** allow inline router definition ([#1877](https://github.com/apify/crawlee/issues/1877)) ([2d241c9](https://github.com/apify/crawlee/commit/2d241c9f88964ebd41a181069c378b6b7b5bf262))





## [3.3.1](https://github.com/apify/crawlee/compare/v3.3.0...v3.3.1) (2023-04-11)


### Bug Fixes

* **jsdom:** use no-op `enqueueLinks` in http crawlers when parsing fails ([fd35270](https://github.com/apify/crawlee/commit/fd35270e7da67a77eb60108e19294f0fd2016706))





# [3.3.0](https://github.com/apify/crawlee/compare/v3.2.2...v3.3.0) (2023-03-09)

**Note:** Version bump only for package @crawlee/http





## [3.2.2](https://github.com/apify/crawlee/compare/v3.2.1...v3.2.2) (2023-02-08)

**Note:** Version bump only for package @crawlee/http





## [3.2.1](https://github.com/apify/crawlee/compare/v3.2.0...v3.2.1) (2023-02-07)

**Note:** Version bump only for package @crawlee/http





# [3.2.0](https://github.com/apify/crawlee/compare/v3.1.4...v3.2.0) (2023-02-07)


### Bug Fixes

* declare missing dependency on `tslib` ([27e96c8](https://github.com/apify/crawlee/commit/27e96c80c26e7fc31809a4b518d699573cb8c662)), closes [#1747](https://github.com/apify/crawlee/issues/1747)





## [3.1.4](https://github.com/apify/crawlee/compare/v3.1.3...v3.1.4) (2022-12-14)

**Note:** Version bump only for package @crawlee/http





## [3.1.3](https://github.com/apify/crawlee/compare/v3.1.2...v3.1.3) (2022-12-07)

**Note:** Version bump only for package @crawlee/http





## 3.1.2 (2022-11-15)

**Note:** Version bump only for package @crawlee/http





## 3.1.1 (2022-11-07)

**Note:** Version bump only for package @crawlee/http





# 3.1.0 (2022-10-13)

**Note:** Version bump only for package @crawlee/http





## [3.0.4](https://github.com/apify/crawlee/compare/v3.0.3...v3.0.4) (2022-08-22)

**Note:** Version bump only for package @crawlee/http
