# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

# [4.0.0](https://github.com/apify/crawlee/compare/v3.18.1...v4.0.0) (2026-12-03)

### Bug Fixes

* **basic:** forward `proxyUrl` from `sendRequest` to the HTTP client ([#4267](https://github.com/apify/crawlee/issues/4267)) ([60c131e](https://github.com/apify/crawlee/commit/60c131e61e6789eaa7b6264f57c616791be14523))
* Deflake tests under high concurrency ([#4059](https://github.com/apify/crawlee/issues/4059)) ([73ee2b8](https://github.com/apify/crawlee/commit/73ee2b87dbda28ff694683b98058d5213009e8b7))
* detect the AWS WAF challenge and CAPTCHA with `retryOnBlocked` ([#4184](https://github.com/apify/crawlee/issues/4184)) ([eda7b94](https://github.com/apify/crawlee/commit/eda7b9480c69aa464f66a650fc73d377baad351c)), closes [#4183](https://github.com/apify/crawlee/issues/4183) [#2277](https://github.com/apify/crawlee/issues/2277) [#4170](https://github.com/apify/crawlee/issues/4170) [#2256](https://github.com/apify/crawlee/issues/2256)
* expand shadow roots without modifying the page ([#4436](https://github.com/apify/crawlee/issues/4436)) ([9336059](https://github.com/apify/crawlee/commit/93360590d460f3581ccc90efb89974b21b262528))
* fetch robots.txt through the crawler's HTTP client like a browser ([#4218](https://github.com/apify/crawlee/issues/4218)) ([e4c8964](https://github.com/apify/crawlee/commit/e4c89640d25d5c123d7ffab6e7f35085fc5ff559))
* prevent iframe expansion failures in `parseWithCheerio` ([#4442](https://github.com/apify/crawlee/issues/4442)) ([446c689](https://github.com/apify/crawlee/commit/446c6898fdcce155c20964c4ef98972d5ec87c0c)), closes [apify/crawlee#3590](https://github.com/apify/crawlee/issues/3590) [#4436](https://github.com/apify/crawlee/issues/4436)
* remove old system info implementation ([db404a1](https://github.com/apify/crawlee/commit/db404a1f0190016a2b6c62dae8d23e4446f700ac))
* Track modifications to crawlingContext.request in adaptive crawler ([#4296](https://github.com/apify/crawlee/issues/4296)) ([6c336ab](https://github.com/apify/crawlee/commit/6c336ab5c827d2fe1407d26508d7a19c8a38b377))
* use one enqueue strategy implementation for enqueueLinks, sitemaps and robots.txt ([#4345](https://github.com/apify/crawlee/issues/4345)) ([b98c573](https://github.com/apify/crawlee/commit/b98c573555318c3e233a9b5bec961b89385e4be7))
* **utils:** accept tel links with a one-digit country code, parameters or percent-encoding ([#4336](https://github.com/apify/crawlee/issues/4336)) ([69487ea](https://github.com/apify/crawlee/commit/69487eac918455882327fe22a0be18bc1b884623))
* **utils:** count a microdata property once when itemref reaches it again ([#4344](https://github.com/apify/crawlee/issues/4344)) ([cf98a4a](https://github.com/apify/crawlee/commit/cf98a4a3ce2dad56701bba0d7af1fbafac96b394))
* **utils:** decode downloadListOfUrls with every Node.js encoding ([#4418](https://github.com/apify/crawlee/issues/4418)) ([0e8556f](https://github.com/apify/crawlee/commit/0e8556f22ffea506e2a8f438e6105d44929207d3)), closes [#3306](https://github.com/apify/crawlee/issues/3306)
* **utils:** don't fetch a sitemap more than once in parseSitemap ([#4412](https://github.com/apify/crawlee/issues/4412)) ([93fdd49](https://github.com/apify/crawlee/commit/93fdd490d7d1f8e93c525ef9dbcc9a902f433a78))
* **utils:** drop query string and fragment from guessed sitemap urls ([#4132](https://github.com/apify/crawlee/issues/4132)) ([91291b2](https://github.com/apify/crawlee/commit/91291b2b443ee3663783788607d000476c58f7e4))
* **utils:** extract URLs with internationalized top-level domains ([#4380](https://github.com/apify/crawlee/issues/4380)) ([019689a](https://github.com/apify/crawlee/commit/019689a733ac12ead5ed349ca3182e70b1cb0d3d))
* **utils:** hash raw sitemap content once per source, not per url ([#4381](https://github.com/apify/crawlee/issues/4381)) ([d2d2ad5](https://github.com/apify/crawlee/commit/d2d2ad569afb639a773bfbe076e1bf80af57028a))
* **utils:** ignore microdata inside `<template>` elements ([#4400](https://github.com/apify/crawlee/issues/4400)) ([7416673](https://github.com/apify/crawlee/commit/74166737df053eff7ad064f39087455c3663d4ad)), closes [#4399](https://github.com/apify/crawlee/issues/4399)
* **utils:** keep sitemap URLs written as CDATA surrounded by whitespace ([#4250](https://github.com/apify/crawlee/issues/4250)) ([829fd57](https://github.com/apify/crawlee/commit/829fd5743355279c5ed0047a371ef55764866fdc)), closes [#2709](https://github.com/apify/crawlee/issues/2709)
* **utils:** keep sitemap.txt lines apart when a chunk ends on a line break ([#4329](https://github.com/apify/crawlee/issues/4329)) ([d01f814](https://github.com/apify/crawlee/commit/d01f814904a25deabed5c4072a63650eeb1c6123))
* **utils:** keep urls from the other sitemaps when one sitemap is malformed ([#4249](https://github.com/apify/crawlee/issues/4249)) ([9e6d897](https://github.com/apify/crawlee/commit/9e6d897a3e138784df54c2975209afb0a0d35fd5))
* **utils:** keep whitespace of elements nested in `<pre>` in htmlToText ([#4348](https://github.com/apify/crawlee/issues/4348)) ([b04cf00](https://github.com/apify/crawlee/commit/b04cf00cdb2aaff0aebc706a715e4faa57b1f99c))
* **utils:** leave iframe, noembed and noframes fallback text out of htmlToText ([#4435](https://github.com/apify/crawlee/issues/4435)) ([aeae028](https://github.com/apify/crawlee/commit/aeae0284cb4fa6725a4e76a236d984d3045425b4))
* **utils:** load SAX parser from CommonJS default export ([#4186](https://github.com/apify/crawlee/issues/4186)) ([5d55386](https://github.com/apify/crawlee/commit/5d55386965de74514f32808663050160b2205df2))
* **utils:** order microdata properties reached through itemref in tree order ([#4410](https://github.com/apify/crawlee/issues/4410)) ([16f5e26](https://github.com/apify/crawlee/commit/16f5e264c2ccbf2ff2a2ea36e2715806673e5828))
* **utils:** parse gzipped sitemaps with no inner file extension ([#4330](https://github.com/apify/crawlee/issues/4330)) ([3ecbb9a](https://github.com/apify/crawlee/commit/3ecbb9a842a74274e6cecd4a4c531034c73c8a50))
* **utils:** parse sitemaps whose elements use a namespace prefix ([#4393](https://github.com/apify/crawlee/issues/4393)) ([2587878](https://github.com/apify/crawlee/commit/258787857d0b36ca17bb19a2a9fd131b35b658ab))
* **utils:** read mailto links with a query or several recipients ([#4335](https://github.com/apify/crawlee/issues/4335)) ([b18c587](https://github.com/apify/crawlee/commit/b18c587f83d267bd5995c07043fcc7be02681500))
* **utils:** read sitemap values split by CDATA sections or comments ([#4434](https://github.com/apify/crawlee/issues/4434)) ([6aed6f2](https://github.com/apify/crawlee/commit/6aed6f204add3976d7471a3f61d8702a54fdba5e)), closes [#4250](https://github.com/apify/crawlee/issues/4250)
* **utils:** separate HTML5 block elements and table headers in htmlToText ([#4366](https://github.com/apify/crawlee/issues/4366)) ([589621f](https://github.com/apify/crawlee/commit/589621f0d33b99d30426cf7bd6c2dafa5a6f18f4))
* **utils:** skip `<template>` content in htmlToText ([#4399](https://github.com/apify/crawlee/issues/4399)) ([1ef2a93](https://github.com/apify/crawlee/commit/1ef2a93bc3ac9932c22035228eac9936a7b71d52))
* **utils:** treat a missing robots.txt (HTTP 404) as allow-all ([#4171](https://github.com/apify/crawlee/issues/4171)) ([f3fd764](https://github.com/apify/crawlee/commit/f3fd76482f2e2f1c983160fc79bf942c0ec4b694))

### Features

* `fetch` API for custom http clients ([#3326](https://github.com/apify/crawlee/issues/3326)) ([e44f7f3](https://github.com/apify/crawlee/commit/e44f7f3c025e1fc2f2954e33b6b4d5ae74bd4ce7)), closes [#3071](https://github.com/apify/crawlee/issues/3071) [#3314](https://github.com/apify/crawlee/issues/3314)
* add `AbortSignal` and rename `timeout` → `timeoutMillis` in `SendRequestOptions` ([#3457](https://github.com/apify/crawlee/issues/3457)) ([c3e5697](https://github.com/apify/crawlee/commit/c3e56970a601d791d0c8b2199dc510527834d84b))
* custom `httpClient` implementation for `@crawlee/utils` and `Request` storages ([#3306](https://github.com/apify/crawlee/issues/3306)) ([b96749d](https://github.com/apify/crawlee/commit/b96749ddf2160045119b8b86a5913b6cc97a0c9b)), closes [#3030](https://github.com/apify/crawlee/issues/3030) [#3275](https://github.com/apify/crawlee/issues/3275)
* implement per-domain request throttling (ThrottlingRequestManager) ([#3741](https://github.com/apify/crawlee/issues/3741)) ([7bca635](https://github.com/apify/crawlee/commit/7bca6357956567bd632d9620c6caab462c3f43cd))
* make `cheerio` and `proxy-chain` imports dynamic ([#3836](https://github.com/apify/crawlee/issues/3836)) ([fcca6fe](https://github.com/apify/crawlee/commit/fcca6fee894b92735242a817d07126c2842dae79))
* move autoscaling helpers to `@crawlee/core` ([#3835](https://github.com/apify/crawlee/issues/3835)) ([e614738](https://github.com/apify/crawlee/commit/e614738e6544e2efdbcb86a434928b8cc19b7585))
* **utils:** add `extractMicrodata` helper ([#3233](https://github.com/apify/crawlee/issues/3233)) ([a6961b2](https://github.com/apify/crawlee/commit/a6961b21779e5659aecd5b73bbbdee71810c4e05)), closes [#276](https://github.com/apify/crawlee/issues/276)
* **utils:** split exports into public and /internal entry points ([#3991](https://github.com/apify/crawlee/issues/3991)) ([6a94b86](https://github.com/apify/crawlee/commit/6a94b86a38bd15a06d3f894b65a5df2ae5206bfa)), closes [#3079](https://github.com/apify/crawlee/issues/3079)

### Performance Improvements

* **core:** compile the per-request zod schemas ([#4123](https://github.com/apify/crawlee/issues/4123)) ([8c8ac17](https://github.com/apify/crawlee/commit/8c8ac17d2b5d9e9f0608b61331eff1755ecbaaa1))
* import only cheerio/slim in cheerio/http crawlers and utils ([#4114](https://github.com/apify/crawlee/issues/4114)) ([6864be3](https://github.com/apify/crawlee/commit/6864be3a848206c2425aa869024f7e3b4362ffde))
* lazy-load `file-type` and `csv-stringify` ([#3989](https://github.com/apify/crawlee/issues/3989)) ([60c4b55](https://github.com/apify/crawlee/commit/60c4b55491ad634724f804819b9d1b22f70cf154)), closes [#3549](https://github.com/apify/crawlee/issues/3549)
* **utils:** lazily import sax ([#4001](https://github.com/apify/crawlee/issues/4001)) ([e09444c](https://github.com/apify/crawlee/commit/e09444c88f8a4fcc4218c6bb29a8ad654b1a8ee0)), closes [#3549](https://github.com/apify/crawlee/issues/3549)
* **utils:** make htmlToText linear in the number of nodes ([#4322](https://github.com/apify/crawlee/issues/4322)) ([4030aa9](https://github.com/apify/crawlee/commit/4030aa95239ba5b8fd8de5e00fc9e4cb4a2a575f))

### BREAKING CHANGES

* Centralize KVS value semantics in @crawlee/core ([#3774](https://github.com/apify/crawlee/issues/3774))
* Continue public API minimization ([#4036](https://github.com/apify/crawlee/issues/4036))
* Continued public surface minimization ([#4060](https://github.com/apify/crawlee/issues/4060))
* import only cheerio/slim in cheerio/http crawlers and utils ([#4114](https://github.com/apify/crawlee/issues/4114))
* Privatize unintentionally exposed internals ([#3893](https://github.com/apify/crawlee/issues/3893))
* remove the Google Sheets URL rewrite from `downloadListOfUrls` ([#4377](https://github.com/apify/crawlee/issues/4377))
* remove unused exports from `@crawlee/utils` ([#3929](https://github.com/apify/crawlee/issues/3929))
* Rename `StorageClient` to `StorageBackend` ([#3825](https://github.com/apify/crawlee/issues/3825))
* **core:** the crawler-only exports of `@crawlee/core` moved to
  `@crawlee/basic`.
* The project is now native ESM without a CJS alternative. This is fine since all supported node versions allow `require(esm)`.

  Also all the dependencies are updated to the latest versions, including cheerio v1.
* unify argument validation to zod ([#3935](https://github.com/apify/crawlee/issues/3935))
* use native private class fields and remove underscore prefixes ([#3980](https://github.com/apify/crawlee/issues/3980))


## [3.18.3](https://github.com/apify/crawlee/compare/v3.18.2...v3.18.3) (2026-12-03)

### Bug Fixes

* expand shadow roots without modifying the page ([#4437](https://github.com/apify/crawlee/issues/4437)) ([51609f7](https://github.com/apify/crawlee/commit/51609f759a82c1b3a056a0d961938c858c4af386)), closes [#4436](https://github.com/apify/crawlee/issues/4436)
* prevent iframe expansion failures in `parseWithCheerio` ([#4444](https://github.com/apify/crawlee/issues/4444)) ([ce6be81](https://github.com/apify/crawlee/commit/ce6be81bebdcb3f54be3808e408a89121c6b077d)), closes [#4442](https://github.com/apify/crawlee/issues/4442) [apify/crawlee#3590](https://github.com/apify/crawlee/issues/3590)
* **utils:** hash raw sitemap content once per source, not per url ([#4382](https://github.com/apify/crawlee/issues/4382)) ([4b14318](https://github.com/apify/crawlee/commit/4b143183cc62305f209e9c45ee3aad45a224c907)), closes [#4381](https://github.com/apify/crawlee/issues/4381)


## [3.18.2](https://github.com/apify/crawlee/compare/v3.18.1...v3.18.2) (2026-09-29)

**Note:** Version bump only for package @crawlee/utils





## [3.18.1](https://github.com/apify/crawlee/compare/v3.18.0...v3.18.1) (2026-08-12)

**Note:** Version bump only for package @crawlee/utils





# [3.18.0](https://github.com/apify/crawlee/compare/v3.17.0...v3.18.0) (2026-08-04)

### Bug Fixes

* filter sitemap-derived URLs by enqueue strategy ([#3797](https://github.com/apify/crawlee/issues/3797)) ([9dc3160](https://github.com/apify/crawlee/commit/9dc3160e6b83c549c29c188b7a88fdc8a612be62))
* **sitemap:** recognize sitemap_index as a valid input sitemap url ([#3909](https://github.com/apify/crawlee/issues/3909)) ([eacab5e](https://github.com/apify/crawlee/commit/eacab5e155aeb5dca62cd0c03ef3553be65dd32b))
* **utils:** advance the CPU tick baseline in systemInfoV2 getCurrentCpuTicks ([#3824](https://github.com/apify/crawlee/issues/3824)) ([bb23800](https://github.com/apify/crawlee/commit/bb238007e34009371807742ba11ecbb9974887b3))
* **utils:** allow apostrophes and asterisks in extracted URLs ([#3790](https://github.com/apify/crawlee/issues/3790)) ([e9baffd](https://github.com/apify/crawlee/commit/e9baffd78ec42079d5c9a8a6e62d43a594ae42c8)), closes [#2755](https://github.com/apify/crawlee/issues/2755)
* **utils:** prevent ReDoS in social email regex ([#3845](https://github.com/apify/crawlee/issues/3845)) ([d6a2b39](https://github.com/apify/crawlee/commit/d6a2b39252c0f00290e75a73def057fd39625525))
* **utils:** prevent sitemap metadata leak across url without loc ([#3795](https://github.com/apify/crawlee/issues/3795)) ([895ed62](https://github.com/apify/crawlee/commit/895ed6264d7eadc5306b92303aeb99bff41cb286))
* **utils:** use article:* selectors for article Open Graph properties ([#3789](https://github.com/apify/crawlee/issues/3789)) ([b660506](https://github.com/apify/crawlee/commit/b6605065fc4d7b692bcdac3ee2004042e8de7457))


# [3.17.0](https://github.com/apify/crawlee/compare/v3.16.0...v3.17.0) (2026-06-04)


### Bug Fixes

* add network timeouts to discoverValidSitemaps to prevent indefinite hangs ([#3429](https://github.com/apify/crawlee/issues/3429)) ([ee90835](https://github.com/apify/crawlee/commit/ee90835d2cbbea55815f6e417450b8c3d6b140ce))
* **core:** apply object searchParams in HTTP request options ([#3622](https://github.com/apify/crawlee/issues/3622)) ([d32946e](https://github.com/apify/crawlee/commit/d32946efbdc95bf71dfcae67b4509244e1857956))
* log warning when Sitemap.load returns empty sitemap due to loading error ([#3462](https://github.com/apify/crawlee/issues/3462)) ([2cf9c1c](https://github.com/apify/crawlee/commit/2cf9c1cd9fca21ea5113ee1404dae3a6a652fec0))
* Prevent accidental request dropping with `maxRequestsPerCrawl` ([#3531](https://github.com/apify/crawlee/issues/3531)) ([b23319b](https://github.com/apify/crawlee/commit/b23319bbe8c171541f17f343f718867e25bdb620))
* prevent v3 sitemap discovery init hangs in discoverValidSitemaps ([#3434](https://github.com/apify/crawlee/issues/3434)) ([6c04f92](https://github.com/apify/crawlee/commit/6c04f923ceca6963e25ad73ebd41e480b0d7c0e4)), closes [#3412](https://github.com/apify/crawlee/issues/3412)
* using GET for candidate checks - sitemaps ([#3464](https://github.com/apify/crawlee/issues/3464)) ([f82eb04](https://github.com/apify/crawlee/commit/f82eb04673b6a9afd0e56dac374a2fa5c91b42e0)), closes [#3463](https://github.com/apify/crawlee/issues/3463)


### Features

* **utils:** add sitemapFilter option to parseSitemap ([#3557](https://github.com/apify/crawlee/issues/3557)) ([1d4f6b9](https://github.com/apify/crawlee/commit/1d4f6b9ca44b8224f14584c337bd80209eea3819))





# [3.16.0](https://github.com/apify/crawlee/compare/v3.15.3...v3.16.0) (2026-02-06)


### Bug Fixes

* more permissive accept ([#3373](https://github.com/apify/crawlee/issues/3373)) ([d03af1b](https://github.com/apify/crawlee/commit/d03af1bee6bceae54f18e36386bbeaabdeaf3c2a)), closes [#3242](https://github.com/apify/crawlee/issues/3242)


### Features

* **utils:** add `discoverValidSitemaps` utility ([#3339](https://github.com/apify/crawlee/issues/3339)) ([29f52ed](https://github.com/apify/crawlee/commit/29f52eddd4992b6b78b96c27e5424074a33f2496))





## [3.15.3](https://github.com/apify/crawlee/compare/v3.15.2...v3.15.3) (2025-11-10)

**Note:** Version bump only for package @crawlee/utils





## [3.15.2](https://github.com/apify/crawlee/compare/v3.15.1...v3.15.2) (2025-10-23)


### Features

* export cheerio types in all crawler packages ([#3204](https://github.com/apify/crawlee/issues/3204)) ([f05790b](https://github.com/apify/crawlee/commit/f05790b8c4e77056fd3cdbdd6d6abe3186ddf104))





## [3.15.1](https://github.com/apify/crawlee/compare/v3.15.0...v3.15.1) (2025-09-26)

**Note:** Version bump only for package @crawlee/utils





# [3.15.0](https://github.com/apify/crawlee/compare/v3.14.1...v3.15.0) (2025-09-17)

**Note:** Version bump only for package @crawlee/utils





## [3.14.1](https://github.com/apify/crawlee/compare/v3.14.0...v3.14.1) (2025-08-05)

**Note:** Version bump only for package @crawlee/utils





# [3.14.0](https://github.com/apify/crawlee/compare/v3.13.10...v3.14.0) (2025-07-25)


### Bug Fixes

* validation of iterables when adding requests to the queue ([#3091](https://github.com/apify/crawlee/issues/3091)) ([529a1dd](https://github.com/apify/crawlee/commit/529a1dd57278efef4fb2013e79a09fd1bc8594a5)), closes [#3063](https://github.com/apify/crawlee/issues/3063)





## [3.13.10](https://github.com/apify/crawlee/compare/v3.13.9...v3.13.10) (2025-07-09)

**Note:** Version bump only for package @crawlee/utils





## [3.13.9](https://github.com/apify/crawlee/compare/v3.13.8...v3.13.9) (2025-06-27)


### Bug Fixes

* Do not log 'malformed sitemap content' on network errors in `Sitemap.tryCommonNames` ([#3015](https://github.com/apify/crawlee/issues/3015)) ([64a090f](https://github.com/apify/crawlee/commit/64a090ffbba5c69730ec0616e415a1eadf4bc7b3)), closes [#2884](https://github.com/apify/crawlee/issues/2884)


### Features

* Accept (Async)Iterables in `addRequests` methods ([#3013](https://github.com/apify/crawlee/issues/3013)) ([a4ab748](https://github.com/apify/crawlee/commit/a4ab74852c3c60bdbc96035f54b16d125220f699)), closes [#2980](https://github.com/apify/crawlee/issues/2980)





## [3.13.8](https://github.com/apify/crawlee/compare/v3.13.7...v3.13.8) (2025-06-16)


### Bug Fixes

* Persist rendering type detection results in `AdaptivePlaywrightCrawler` ([#2987](https://github.com/apify/crawlee/issues/2987)) ([76431ba](https://github.com/apify/crawlee/commit/76431badf8a55892303d9b53fe23e029fad9cb18)), closes [#2899](https://github.com/apify/crawlee/issues/2899)





## [3.13.7](https://github.com/apify/crawlee/compare/v3.13.6...v3.13.7) (2025-06-06)

**Note:** Version bump only for package @crawlee/utils





## [3.13.6](https://github.com/apify/crawlee/compare/v3.13.5...v3.13.6) (2025-06-05)

**Note:** Version bump only for package @crawlee/utils





## [3.13.5](https://github.com/apify/crawlee/compare/v3.13.4...v3.13.5) (2025-05-20)

**Note:** Version bump only for package @crawlee/utils





## [3.13.4](https://github.com/apify/crawlee/compare/v3.13.3...v3.13.4) (2025-05-14)


### Bug Fixes

* **social:** extract emails from each text node separately ([#2952](https://github.com/apify/crawlee/issues/2952)) ([799afc1](https://github.com/apify/crawlee/commit/799afc1dbb6843efa9d585823674ea75b9b352ea))





## [3.13.3](https://github.com/apify/crawlee/compare/v3.13.2...v3.13.3) (2025-05-05)

**Note:** Version bump only for package @crawlee/utils





## [3.13.2](https://github.com/apify/crawlee/compare/v3.13.1...v3.13.2) (2025-04-08)

**Note:** Version bump only for package @crawlee/utils





## [3.13.1](https://github.com/apify/crawlee/compare/v3.13.0...v3.13.1) (2025-04-07)


### Bug Fixes

* rename `RobotsFile` to `RobotsTxtFile` ([#2913](https://github.com/apify/crawlee/issues/2913)) ([3160f71](https://github.com/apify/crawlee/commit/3160f717e865326476d78089d778cbc7d35aa58d)), closes [#2910](https://github.com/apify/crawlee/issues/2910)


### Features

* add `respectRobotsTxtFile` crawler option ([#2910](https://github.com/apify/crawlee/issues/2910)) ([0eabed1](https://github.com/apify/crawlee/commit/0eabed1f13070d902c2c67b340621830a7f64464))





# [3.13.0](https://github.com/apify/crawlee/compare/v3.12.2...v3.13.0) (2025-03-04)


### Features

* improved cross platform metric collection ([#2834](https://github.com/apify/crawlee/issues/2834)) ([e41b2f7](https://github.com/apify/crawlee/commit/e41b2f744513dd80aa05336eedfa1c08c54d3832)), closes [#2771](https://github.com/apify/crawlee/issues/2771)





## [3.12.2](https://github.com/apify/crawlee/compare/v3.12.1...v3.12.2) (2025-01-27)

**Note:** Version bump only for package @crawlee/utils





## [3.12.1](https://github.com/apify/crawlee/compare/v3.12.0...v3.12.1) (2024-12-04)


### Bug Fixes

* **social:** support new URL formats for Facebook, YouTube and X ([#2758](https://github.com/apify/crawlee/issues/2758)) ([4c95847](https://github.com/apify/crawlee/commit/4c95847d5cedd6514620ccab31d5b242ba76de80)), closes [#525](https://github.com/apify/crawlee/issues/525)





# [3.12.0](https://github.com/apify/crawlee/compare/v3.11.5...v3.12.0) (2024-11-04)


### Bug Fixes

* `.trim()` urls from pretty-printed sitemap.xml files ([#2709](https://github.com/apify/crawlee/issues/2709)) ([802a6fe](https://github.com/apify/crawlee/commit/802a6fea7b2125e2b36d740fc2d5d131de5d53ed)), closes [#2698](https://github.com/apify/crawlee/issues/2698)


### Features

* allow using other HTTP clients ([#2661](https://github.com/apify/crawlee/issues/2661)) ([568c655](https://github.com/apify/crawlee/commit/568c6556d79ce91654c8a715d1d1729d7d6ed8ef)), closes [#2659](https://github.com/apify/crawlee/issues/2659)





## [3.11.5](https://github.com/apify/crawlee/compare/v3.11.4...v3.11.5) (2024-10-04)

**Note:** Version bump only for package @crawlee/utils





## [3.11.4](https://github.com/apify/crawlee/compare/v3.11.3...v3.11.4) (2024-09-23)


### Bug Fixes

* `SitemapRequestList.teardown()` doesn't break `persistState` calls ([#2673](https://github.com/apify/crawlee/issues/2673)) ([fb2c5cd](https://github.com/apify/crawlee/commit/fb2c5cdaa47e2d3a91ade726cfba3091917a0137)), closes [/github.com/apify/crawlee/blob/f3eb99d9fa9a7aa0ec1dcb9773e666a9ac14fb76/packages/core/src/storages/sitemap_request_list.ts#L446](https://github.com//github.com/apify/crawlee/blob/f3eb99d9fa9a7aa0ec1dcb9773e666a9ac14fb76/packages/core/src/storages/sitemap_request_list.ts/issues/L446) [#2672](https://github.com/apify/crawlee/issues/2672)





## [3.11.3](https://github.com/apify/crawlee/compare/v3.11.2...v3.11.3) (2024-09-03)


### Bug Fixes

* improve `FACEBOOK_REGEX` to match older style page URLs ([#2650](https://github.com/apify/crawlee/issues/2650)) ([a005e69](https://github.com/apify/crawlee/commit/a005e699682cbf4bb2e48ff92cf2bbf3e0d2be26)), closes [#2216](https://github.com/apify/crawlee/issues/2216)





## [3.11.2](https://github.com/apify/crawlee/compare/v3.11.1...v3.11.2) (2024-08-28)


### Bug Fixes

* use namespace imports for cheerio to be compatible with v1 ([#2641](https://github.com/apify/crawlee/issues/2641)) ([f48296f](https://github.com/apify/crawlee/commit/f48296f6cba7b81fe102d4b874505c27f93d9fc1))


### Features

* resilient sitemap loading ([#2619](https://github.com/apify/crawlee/issues/2619)) ([1dd7660](https://github.com/apify/crawlee/commit/1dd76601e03de4541964116b3a77376e233ea22b))





## [3.11.1](https://github.com/apify/crawlee/compare/v3.11.0...v3.11.1) (2024-07-24)


### Bug Fixes

* use `getHTML` in the shadow root expansion ([#2587](https://github.com/apify/crawlee/issues/2587)) ([a244d62](https://github.com/apify/crawlee/commit/a244d62cca03d628677eca8a5adcf41e33c51dee)), closes [#2583](https://github.com/apify/crawlee/issues/2583)





# [3.11.0](https://github.com/apify/crawlee/compare/v3.10.5...v3.11.0) (2024-07-09)


### Features

* Sitemap-based request list implementation ([#2498](https://github.com/apify/crawlee/issues/2498)) ([7bf8f0b](https://github.com/apify/crawlee/commit/7bf8f0bcd4cc81e02c7cc60e82dfe7a0cdd80938))





## [3.10.5](https://github.com/apify/crawlee/compare/v3.10.4...v3.10.5) (2024-06-12)

**Note:** Version bump only for package @crawlee/utils





## [3.10.4](https://github.com/apify/crawlee/compare/v3.10.3...v3.10.4) (2024-06-11)

**Note:** Version bump only for package @crawlee/utils





## [3.10.3](https://github.com/apify/crawlee/compare/v3.10.2...v3.10.3) (2024-06-07)


### Bug Fixes

* respect implicit router when no `requestHandler` is provided in `AdaptiveCrawler` ([#2518](https://github.com/apify/crawlee/issues/2518)) ([31083aa](https://github.com/apify/crawlee/commit/31083aa27ddd51827f73c7ac4290379ec7a81283))





## [3.10.2](https://github.com/apify/crawlee/compare/v3.10.1...v3.10.2) (2024-06-03)


### Bug Fixes

* Autodetect sitemap filetype from content ([#2497](https://github.com/apify/crawlee/issues/2497)) ([62a9f40](https://github.com/apify/crawlee/commit/62a9f4036dba92d07547af489ac8b6c7974faa6f)), closes [#2461](https://github.com/apify/crawlee/issues/2461)


### Features

* Loading sitemaps from string ([#2496](https://github.com/apify/crawlee/issues/2496)) ([38ed0d6](https://github.com/apify/crawlee/commit/38ed0d6ad90a868df9c02632334fec8db9ef29a0)), closes [#2460](https://github.com/apify/crawlee/issues/2460)





## [3.10.1](https://github.com/apify/crawlee/compare/v3.10.0...v3.10.1) (2024-05-23)


### Bug Fixes

* adjust `URL_NO_COMMAS_REGEX` regexp to allow single character hostnames ([#2492](https://github.com/apify/crawlee/issues/2492)) ([ec802e8](https://github.com/apify/crawlee/commit/ec802e85f54022616e5bdcc1a6fd1bd43e1b3ace)), closes [#2487](https://github.com/apify/crawlee/issues/2487)





# [3.10.0](https://github.com/apify/crawlee/compare/v3.9.2...v3.10.0) (2024-05-16)


### Bug Fixes

* malformed sitemap url when sitemap index child contains querystring ([#2430](https://github.com/apify/crawlee/issues/2430)) ([e4cd41c](https://github.com/apify/crawlee/commit/e4cd41c49999af270fbe2476a61d92c8e3502463))
* return true when robots.isAllowed returns undefined ([#2439](https://github.com/apify/crawlee/issues/2439)) ([6f541f8](https://github.com/apify/crawlee/commit/6f541f8c4ea9b1e94eb506383019397676fd79fe)), closes [#2437](https://github.com/apify/crawlee/issues/2437)
* sitemap `content-type` check breaks on `content-type` parameters ([#2442](https://github.com/apify/crawlee/issues/2442)) ([db7d372](https://github.com/apify/crawlee/commit/db7d37256a49820e3e584165fff42377042ec258))


### Features

* implement ErrorSnapshotter for error context capture ([#2332](https://github.com/apify/crawlee/issues/2332)) ([e861dfd](https://github.com/apify/crawlee/commit/e861dfdb451ae32fb1e0c7749c6b59744654b303)), closes [#2280](https://github.com/apify/crawlee/issues/2280)





## [3.9.2](https://github.com/apify/crawlee/compare/v3.9.1...v3.9.2) (2024-04-17)


### Features

* **sitemap:** Support CDATA in sitemaps ([#2424](https://github.com/apify/crawlee/issues/2424)) ([635f046](https://github.com/apify/crawlee/commit/635f046b7933e0ad1b0ee627a22a9adaf21847d3))





## [3.9.1](https://github.com/apify/crawlee/compare/v3.9.0...v3.9.1) (2024-04-11)

**Note:** Version bump only for package @crawlee/utils





# [3.9.0](https://github.com/apify/crawlee/compare/v3.8.2...v3.9.0) (2024-04-10)


### Bug Fixes

* sitemaps support `application/xml` ([#2408](https://github.com/apify/crawlee/issues/2408)) ([cbcf47a](https://github.com/apify/crawlee/commit/cbcf47a7b991a8b88a6c2a46f3684444d776fcdd))


### Features

* expand #shadow-root elements automatically in `parseWithCheerio` helper ([#2396](https://github.com/apify/crawlee/issues/2396)) ([a05b3a9](https://github.com/apify/crawlee/commit/a05b3a93a9b57926b353df0e79d846b5024c42ac))





## [3.8.2](https://github.com/apify/crawlee/compare/v3.8.1...v3.8.2) (2024-03-21)


### Bug Fixes

* correctly report gzip decompression errors ([#2368](https://github.com/apify/crawlee/issues/2368)) ([84a2f17](https://github.com/apify/crawlee/commit/84a2f1733033bf247b2cede3f1728e75bf2c8ff9))





## [3.8.1](https://github.com/apify/crawlee/compare/v3.8.0...v3.8.1) (2024-02-22)

**Note:** Version bump only for package @crawlee/utils





# [3.8.0](https://github.com/apify/crawlee/compare/v3.7.3...v3.8.0) (2024-02-21)


### Features

* add Sitemap.tryCommonNames to check well known sitemap locations ([#2311](https://github.com/apify/crawlee/issues/2311)) ([85589f1](https://github.com/apify/crawlee/commit/85589f167196ac49c0cc10664ab3e9e5595208ed)), closes [#2307](https://github.com/apify/crawlee/issues/2307)
* **core:** add `userAgent` parameter to `RobotsFile.isAllowed()` + `RobotsFile.from()` helper ([#2338](https://github.com/apify/crawlee/issues/2338)) ([343c159](https://github.com/apify/crawlee/commit/343c159f20546a2006db33da4674e6ffd77db572))
* Support plain-text sitemap files (sitemap.txt) ([#2315](https://github.com/apify/crawlee/issues/2315)) ([0bee7da](https://github.com/apify/crawlee/commit/0bee7daf9509fe61c8d83799e706f0bb030257ec))





## [3.7.3](https://github.com/apify/crawlee/compare/v3.7.2...v3.7.3) (2024-01-30)


### Bug Fixes

* pass on an invisible CF turnstile ([#2277](https://github.com/apify/crawlee/issues/2277)) ([d8734e7](https://github.com/apify/crawlee/commit/d8734e765238115d9cba6dda9c649ad8573890d8)), closes [#2256](https://github.com/apify/crawlee/issues/2256)





## [3.7.2](https://github.com/apify/crawlee/compare/v3.7.1...v3.7.2) (2024-01-09)

**Note:** Version bump only for package @crawlee/utils





## [3.7.1](https://github.com/apify/crawlee/compare/v3.7.0...v3.7.1) (2024-01-02)


### Bug Fixes

* ES2022 build compatibility and move to NodeNext for module ([#2258](https://github.com/apify/crawlee/issues/2258)) ([7fe1e68](https://github.com/apify/crawlee/commit/7fe1e685904660c8446aafdf739fd1212684b48c)), closes [#2257](https://github.com/apify/crawlee/issues/2257)





# [3.7.0](https://github.com/apify/crawlee/compare/v3.6.2...v3.7.0) (2023-12-21)


### Bug Fixes

* `retryOnBlocked` doesn't override the blocked HTTP codes ([#2243](https://github.com/apify/crawlee/issues/2243)) ([81672c3](https://github.com/apify/crawlee/commit/81672c3d1db1dcdcffb868de5740addff82cf112))


### Features

* robots.txt and sitemap.xml utils ([#2214](https://github.com/apify/crawlee/issues/2214)) ([fdfec4f](https://github.com/apify/crawlee/commit/fdfec4f4d0a0f925b49015d2d63932c4a82555ba)), closes [#2187](https://github.com/apify/crawlee/issues/2187)





## [3.6.2](https://github.com/apify/crawlee/compare/v3.6.1...v3.6.2) (2023-11-26)

**Note:** Version bump only for package @crawlee/utils





## [3.6.1](https://github.com/apify/crawlee/compare/v3.6.0...v3.6.1) (2023-11-15)

**Note:** Version bump only for package @crawlee/utils





# [3.6.0](https://github.com/apify/crawlee/compare/v3.5.8...v3.6.0) (2023-11-15)


### Features

* got-scraping v4 ([#2110](https://github.com/apify/crawlee/issues/2110)) ([2f05ed2](https://github.com/apify/crawlee/commit/2f05ed22b203f688095300400bb0e6d03a03283c))





## [3.5.8](https://github.com/apify/crawlee/compare/v3.5.7...v3.5.8) (2023-10-17)


### Bug Fixes

* refactor `extractUrls` to split the text line by line first ([#2122](https://github.com/apify/crawlee/issues/2122)) ([7265cd7](https://github.com/apify/crawlee/commit/7265cd7148bb4889d60434d671f153387fb5a4dd))





## [3.5.7](https://github.com/apify/crawlee/compare/v3.5.6...v3.5.7) (2023-10-05)

**Note:** Version bump only for package @crawlee/utils





## [3.5.6](https://github.com/apify/crawlee/compare/v3.5.5...v3.5.6) (2023-10-04)


### Features

* add incapsula iframe selector to the blocked list ([#2111](https://github.com/apify/crawlee/issues/2111)) ([2b17d8a](https://github.com/apify/crawlee/commit/2b17d8a797dec2824a0063792aa7bd3fce8dccae)), closes [apify/store-website-content-crawler#154](https://github.com/apify/store-website-content-crawler/issues/154)





## [3.5.5](https://github.com/apify/crawlee/compare/v3.5.4...v3.5.5) (2023-10-02)

**Note:** Version bump only for package @crawlee/utils





## [3.5.4](https://github.com/apify/crawlee/compare/v3.5.3...v3.5.4) (2023-09-11)

**Note:** Version bump only for package @crawlee/utils





## [3.5.3](https://github.com/apify/crawlee/compare/v3.5.2...v3.5.3) (2023-08-31)


### Bug Fixes

* pin all internal dependencies ([#2041](https://github.com/apify/crawlee/issues/2041)) ([d6f2b17](https://github.com/apify/crawlee/commit/d6f2b172d4a6776137c7893ca798d5b4a9408e79)), closes [#2040](https://github.com/apify/crawlee/issues/2040)





## [3.5.2](https://github.com/apify/crawlee/compare/v3.5.1...v3.5.2) (2023-08-21)

**Note:** Version bump only for package @crawlee/utils





## [3.5.1](https://github.com/apify/crawlee/compare/v3.5.0...v3.5.1) (2023-08-16)

**Note:** Version bump only for package @crawlee/utils





# [3.5.0](https://github.com/apify/crawlee/compare/v3.4.2...v3.5.0) (2023-07-31)


### Features

* retire session on proxy error ([#2002](https://github.com/apify/crawlee/issues/2002)) ([8c0928b](https://github.com/apify/crawlee/commit/8c0928b24ceabefc454f8114ac30a27023709010)), closes [#1912](https://github.com/apify/crawlee/issues/1912)





## [3.4.2](https://github.com/apify/crawlee/compare/v3.4.1...v3.4.2) (2023-07-19)


### Features

* retryOnBlocked detects blocked webpage ([#1956](https://github.com/apify/crawlee/issues/1956)) ([766fa9b](https://github.com/apify/crawlee/commit/766fa9b88029e9243a7427075384c1abe85c70c8))





## [3.4.1](https://github.com/apify/crawlee/compare/v3.4.0...v3.4.1) (2023-07-13)

**Note:** Version bump only for package @crawlee/utils





# [3.4.0](https://github.com/apify/crawlee/compare/v3.3.3...v3.4.0) (2023-06-12)

**Note:** Version bump only for package @crawlee/utils





## [3.3.3](https://github.com/apify/crawlee/compare/v3.3.2...v3.3.3) (2023-05-31)

**Note:** Version bump only for package @crawlee/utils





## [3.3.2](https://github.com/apify/crawlee/compare/v3.3.1...v3.3.2) (2023-05-11)

**Note:** Version bump only for package @crawlee/utils





## [3.3.1](https://github.com/apify/crawlee/compare/v3.3.0...v3.3.1) (2023-04-11)


### Bug Fixes

* **jsdom:** delay closing of the window and add some polyfills ([2e81618](https://github.com/apify/crawlee/commit/2e81618afb5f3890495e3e5fcfa037eb3319edc9))





# [3.3.0](https://github.com/apify/crawlee/compare/v3.2.2...v3.3.0) (2023-03-09)


### Bug Fixes

* add `proxyUrl` to `DownloadListOfUrlsOptions` ([779be1e](https://github.com/apify/crawlee/commit/779be1e4f29dff191d02e623eefb1bd5650c14ad)), closes [#1780](https://github.com/apify/crawlee/issues/1780)





## [3.2.2](https://github.com/apify/crawlee/compare/v3.2.1...v3.2.2) (2023-02-08)

**Note:** Version bump only for package @crawlee/utils





## [3.2.1](https://github.com/apify/crawlee/compare/v3.2.0...v3.2.1) (2023-02-07)

**Note:** Version bump only for package @crawlee/utils





# [3.2.0](https://github.com/apify/crawlee/compare/v3.1.4...v3.2.0) (2023-02-07)


### Bug Fixes

* **utils:** add missing dependency on `ow` ([bf0e03c](https://github.com/apify/crawlee/commit/bf0e03cc6ddc103c9337de5cd8dce9bc86c369a3)), closes [#1716](https://github.com/apify/crawlee/issues/1716)





## 3.1.2 (2022-11-15)

**Note:** Version bump only for package @crawlee/utils





## 3.1.1 (2022-11-07)

**Note:** Version bump only for package @crawlee/utils





# 3.1.0 (2022-10-13)

**Note:** Version bump only for package @crawlee/utils





## [3.0.4](https://github.com/apify/crawlee/compare/v3.0.3...v3.0.4) (2022-08-22)

**Note:** Version bump only for package @crawlee/utils
