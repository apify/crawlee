# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

# [4.0.0](https://github.com/apify/crawlee/compare/v3.18.1...v4.0.0) (2026-12-03)

### Bug Fixes

* clean-up cookie handling precedence rules ([#3517](https://github.com/apify/crawlee/issues/3517)) ([1783146](https://github.com/apify/crawlee/commit/1783146a20c659f3e2083f62793675a0d3a45466)), closes [#2744](https://github.com/apify/crawlee/issues/2744)
* declare own `CookieJar` types in `@crawlee/types` ([#3978](https://github.com/apify/crawlee/issues/3978)) ([dd7748d](https://github.com/apify/crawlee/commit/dd7748d649c4056cfdc8532dc8608999bd5c9a7b)), closes [#3945](https://github.com/apify/crawlee/issues/3945)
* honor `followRedirect` in `sendRequest` and drop the unused `encoding` option ([#4469](https://github.com/apify/crawlee/issues/4469)) ([ae4e1c0](https://github.com/apify/crawlee/commit/ae4e1c09ee457cd52070e8c2a301c3f315b564cc)), closes [#4449](https://github.com/apify/crawlee/issues/4449)
* **http-client:** do not forward credentials across cross-origin redirects ([#4137](https://github.com/apify/crawlee/issues/4137)) ([f13d499](https://github.com/apify/crawlee/commit/f13d4990e850475347414b9e2373eca541d6ae79)), closes [#4134](https://github.com/apify/crawlee/issues/4134)
* **http-client:** do not reuse cookies of the previous hop on same-origin redirects ([#4154](https://github.com/apify/crawlee/issues/4154)) ([beaf123](https://github.com/apify/crawlee/commit/beaf123a639361b58b0939e80045cb6df10fbe5b)), closes [#4151](https://github.com/apify/crawlee/issues/4151)
* **http-client:** keep HEAD on a 303 redirect ([#4414](https://github.com/apify/crawlee/issues/4414)) ([59f3d66](https://github.com/apify/crawlee/commit/59f3d66349ebaa94a1cdd64da4e7ceeab9a8b290))
* **http-client:** replay the request body on redirects without throwing ([#4136](https://github.com/apify/crawlee/issues/4136)) ([3d48f47](https://github.com/apify/crawlee/commit/3d48f47b454da36e1eff7f4d2bc5aeb3d4a09255)), closes [#4133](https://github.com/apify/crawlee/issues/4133)
* treat `CookieJar` write methods as potentially throwing ([#3426](https://github.com/apify/crawlee/issues/3426)) ([4738869](https://github.com/apify/crawlee/commit/473886915a4d88164dcb365d835ca7f5b3ab0806))
* When using FetchHttpClient, crash on requests with proxyUrl ([#4510](https://github.com/apify/crawlee/issues/4510)) ([ecee2b4](https://github.com/apify/crawlee/commit/ecee2b4e320b5a8d90ba6e16936b1d7ea758a56b)), closes [#4504](https://github.com/apify/crawlee/issues/4504)

### Features

* `fetch` API for custom http clients ([#3326](https://github.com/apify/crawlee/issues/3326)) ([e44f7f3](https://github.com/apify/crawlee/commit/e44f7f3c025e1fc2f2954e33b6b4d5ae74bd4ce7)), closes [#3071](https://github.com/apify/crawlee/issues/3071) [#3314](https://github.com/apify/crawlee/issues/3314)
* add `AbortSignal` and rename `timeout` → `timeoutMillis` in `SendRequestOptions` ([#3457](https://github.com/apify/crawlee/issues/3457)) ([c3e5697](https://github.com/apify/crawlee/commit/c3e56970a601d791d0c8b2199dc510527834d84b))
* store browser / HTTP client fingerprint in Session ([#3646](https://github.com/apify/crawlee/issues/3646)) ([342dd44](https://github.com/apify/crawlee/commit/342dd44b024af364f5c440b74dad2705339337c9)), closes [#3628](https://github.com/apify/crawlee/issues/3628)

### Performance Improvements

* **http-client:** lazy-load tough-cookie ([#4007](https://github.com/apify/crawlee/issues/4007)) ([ea5b8c2](https://github.com/apify/crawlee/commit/ea5b8c22df349633c4d513afb182d1f23e8eab90))

### BREAKING CHANGES

* Continued public surface minimization ([#4060](https://github.com/apify/crawlee/issues/4060))
* Privatize unintentionally exposed internals ([#3893](https://github.com/apify/crawlee/issues/3893))
* use native private class fields and remove underscore prefixes ([#3980](https://github.com/apify/crawlee/issues/3980))
