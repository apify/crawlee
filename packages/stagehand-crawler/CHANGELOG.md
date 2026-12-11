# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

# [4.0.0](https://github.com/apify/crawlee/compare/v3.18.1...v4.0.0) (2026-12-03)

### Bug Fixes

* **browser-pool:** survive a page.close() that never settles ([#4116](https://github.com/apify/crawlee/issues/4116)) ([3924163](https://github.com/apify/crawlee/commit/3924163a817b428e3cab692140e4047a12c4c69f))
* **browser-pool:** use protocol+host instead of url.origin for SOCKS proxy server ([#4290](https://github.com/apify/crawlee/issues/4290)) ([6911e6b](https://github.com/apify/crawlee/commit/6911e6bb41f61fcc430d1443d120ae60b459f538)), closes [#4289](https://github.com/apify/crawlee/issues/4289)
* Migrate StagehandCrawler to ContextPipeline ([b821af2](https://github.com/apify/crawlee/commit/b821af2fb2ef9a2e468f01c5a14c75f3bf5b0e60))
* **stagehand:** drop the unused `ignoreShadowRoots` and `ignoreIframes` options ([#4467](https://github.com/apify/crawlee/issues/4467)) ([de5f0b2](https://github.com/apify/crawlee/commit/de5f0b2b70fb1e8ab87b6de548b8aa6d512f703c)), closes [#4450](https://github.com/apify/crawlee/issues/4450)

### Features

* Accept custom extensions in the IStatistics interface ([#3982](https://github.com/apify/crawlee/issues/3982)) ([e00e8ce](https://github.com/apify/crawlee/commit/e00e8ce84fba55422e7314c95d561c4dd920f2ca)), closes [#3525](https://github.com/apify/crawlee/issues/3525)
* add user data generics to browser navigation hooks ([#3970](https://github.com/apify/crawlee/issues/3970)) ([28e24b4](https://github.com/apify/crawlee/commit/28e24b4152ddac704f9bc9b253de25d3dbf838c8)), closes [#2063](https://github.com/apify/crawlee/issues/2063) [#2063](https://github.com/apify/crawlee/issues/2063)
* allow navigation hooks to override crawling context members ([#3672](https://github.com/apify/crawlee/issues/3672)) ([a54e308](https://github.com/apify/crawlee/commit/a54e3087f1fa7bb78723f2705511f0c8569bdf3e)), closes [#3660](https://github.com/apify/crawlee/issues/3660)
* infer router route map on the crawler & type request inputs ([#3748](https://github.com/apify/crawlee/issues/3748)) ([2070c10](https://github.com/apify/crawlee/commit/2070c102f7b103b0d77970b1955792ee1df4c103)), closes [#3747](https://github.com/apify/crawlee/issues/3747) [#3851](https://github.com/apify/crawlee/issues/3851) [#3082](https://github.com/apify/crawlee/issues/3082)
* redesign `Configuration` class for v4 ([#3484](https://github.com/apify/crawlee/issues/3484)) ([7b60610](https://github.com/apify/crawlee/commit/7b60610f30fb41475e85c4b0fc54f94c86d85819)), closes [#3080](https://github.com/apify/crawlee/issues/3080)
* redesign request timeouts and allow per-route overrides ([#3860](https://github.com/apify/crawlee/issues/3860)) ([f01b620](https://github.com/apify/crawlee/commit/f01b6203525552a49d12e6fe3d9d5eeb6a2e8a38)), closes [#2951](https://github.com/apify/crawlee/issues/2951) [#1485](https://github.com/apify/crawlee/issues/1485) [apify/apify-shared-js#669](https://github.com/apify/apify-shared-js/issues/669) [#1485](https://github.com/apify/crawlee/issues/1485) [#2951](https://github.com/apify/crawlee/issues/2951)
* simplify `enqueueLinks` interface ([#3533](https://github.com/apify/crawlee/issues/3533)) ([3adf3ae](https://github.com/apify/crawlee/commit/3adf3ae4f1d6d3c0447ec8728ccb75fd27e2ea1b)), closes [#3409](https://github.com/apify/crawlee/issues/3409)

### BREAKING CHANGES

* Continue public API minimization ([#4036](https://github.com/apify/crawlee/issues/4036))
* Continued public surface minimization ([#4060](https://github.com/apify/crawlee/issues/4060))
* Introduce IBrowserPool interface and utilize it in BrowserCrawler ([#3669](https://github.com/apify/crawlee/issues/3669))
* replace `browserPoolOptions` with browser pool factories ([#4026](https://github.com/apify/crawlee/issues/4026))
* unify `config` and `configuration` naming ([#3926](https://github.com/apify/crawlee/issues/3926))
* unify argument validation to zod ([#3935](https://github.com/apify/crawlee/issues/3935))
* use native private class fields and remove underscore prefixes ([#3980](https://github.com/apify/crawlee/issues/3980))


## [3.18.3](https://github.com/apify/crawlee/compare/v3.18.2...v3.18.3) (2026-12-03)

**Note:** Version bump only for package @crawlee/stagehand





## [3.18.2](https://github.com/apify/crawlee/compare/v3.18.1...v3.18.2) (2026-09-29)

### Bug Fixes

* **browser-pool:** survive a page.close() that never settles ([#4108](https://github.com/apify/crawlee/issues/4108)) ([31678af](https://github.com/apify/crawlee/commit/31678afd376aae0994eec2293577ec7e66af65e9)), closes [#1829](https://github.com/apify/crawlee/issues/1829)


## [3.18.1](https://github.com/apify/crawlee/compare/v3.18.0...v3.18.1) (2026-08-12)

**Note:** Version bump only for package @crawlee/stagehand





# [3.18.0](https://github.com/apify/crawlee/compare/v3.17.0...v3.18.0) (2026-08-04)

### Bug Fixes

* **stagehand:** wait for Stagehand to register a page before using it ([#3865](https://github.com/apify/crawlee/issues/3865)) ([238214f](https://github.com/apify/crawlee/commit/238214f9e1586d63837c0b2c7b0a2cfc9a945ae4))

### Features

* opt-in schema validation of request userData per router label ([#3851](https://github.com/apify/crawlee/issues/3851)) ([c7347f9](https://github.com/apify/crawlee/commit/c7347f94f72980b7c424fb4fc7dc8f990f360d70)), closes [#3747](https://github.com/apify/crawlee/issues/3747) [#3748](https://github.com/apify/crawlee/issues/3748) [#3747](https://github.com/apify/crawlee/issues/3747) [#3082](https://github.com/apify/crawlee/issues/3082)
* type-safe router labels via per-label userData map ([#3747](https://github.com/apify/crawlee/issues/3747)) ([1124aca](https://github.com/apify/crawlee/commit/1124aca3c5eb527c097decd7263a6816c411369e)), closes [#3082](https://github.com/apify/crawlee/issues/3082)


# [3.17.0](https://github.com/apify/crawlee/compare/v3.16.0...v3.17.0) (2026-06-04)


### Bug Fixes

* parse proxy URLs correctly when using `useIncognitoPages` ([#3433](https://github.com/apify/crawlee/issues/3433)) ([db2bb68](https://github.com/apify/crawlee/commit/db2bb6817e0d193471330aeed30d1ead8ecee465))


### Features

* add `ignoreProxyCertificate` option for the internal `proxy-chain` instance ([#3418](https://github.com/apify/crawlee/issues/3418)) ([02eec66](https://github.com/apify/crawlee/commit/02eec66ecfaef94dd9903940d7969e72cf4b1fd1)), closes [#3369](https://github.com/apify/crawlee/issues/3369)





# [3.16.0](https://github.com/apify/crawlee/compare/v3.15.3...v3.16.0) (2026-02-06)


### Features

* add `@crawlee/stagehand` package for AI-powered browser automation ([#3331](https://github.com/apify/crawlee/issues/3331)) ([a89cb5a](https://github.com/apify/crawlee/commit/a89cb5abc06ddaa841c98b9b29af13b14dea98f5)), closes [#3064](https://github.com/apify/crawlee/issues/3064)
