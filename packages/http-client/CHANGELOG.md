# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

## [4.0.2](https://github.com/apify/crawlee/compare/v4.0.1...v4.0.2) (2026-12-18)

### Bug Fixes

* **http-client:** drop Content-Type after redirect method rewrite ([#4601](https://github.com/apify/crawlee/issues/4601)) ([f31c7e4](https://github.com/apify/crawlee/commit/f31c7e4f5227f6859e4a6d9a060ecbccfdd8a8b4)), closes [#4599](https://github.com/apify/crawlee/issues/4599)


## [4.0.1](https://github.com/apify/crawlee/compare/v4.0.0...v4.0.1) (2026-12-14)

### Bug Fixes

* accept only http(s) URLs to align with crawlee-python ([#4559](https://github.com/apify/crawlee/issues/4559)) ([372e4c1](https://github.com/apify/crawlee/commit/372e4c1cd2c1513b902b7c50df9be5b25b1c01e9))
* **http-client:** don't resend the body after a redirect switched to GET ([#4590](https://github.com/apify/crawlee/issues/4590)) ([5471855](https://github.com/apify/crawlee/commit/547185559d274ab4ff6b8e0ac30a0cfa67cbcc8f))
* release response bodies that are never read ([#4539](https://github.com/apify/crawlee/issues/4539)) ([341eaac](https://github.com/apify/crawlee/commit/341eaace8df6d828217b599dd08f238aff697f6b)), closes [#4538](https://github.com/apify/crawlee/issues/4538)


# [4.0.0](https://github.com/apify/crawlee/compare/v4.0.0-rc.3...v4.0.0) (2026-12-03)

### Bug Fixes

* When using FetchHttpClient, crash on requests with proxyUrl ([#4510](https://github.com/apify/crawlee/issues/4510)) ([ecee2b4](https://github.com/apify/crawlee/commit/ecee2b4e320b5a8d90ba6e16936b1d7ea758a56b)), closes [#4504](https://github.com/apify/crawlee/issues/4504)
