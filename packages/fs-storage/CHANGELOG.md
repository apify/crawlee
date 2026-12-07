# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

# [4.0.0](https://github.com/apify/crawlee/compare/v3.18.1...v4.0.0) (2026-12-03)

### Bug Fixes

* don't check record existence in getPublicUrl() ([#4086](https://github.com/apify/crawlee/issues/4086)) ([e872b81](https://github.com/apify/crawlee/commit/e872b81fdb229d43479bd7a980af4c1660859b42))
* Fix purgeOnStart on aliased storages ([#4013](https://github.com/apify/crawlee/issues/4013)) ([4dbce0a](https://github.com/apify/crawlee/commit/4dbce0a6b092d7d6996f4e56b5b36d02b06afb40)), closes [#3998](https://github.com/apify/crawlee/issues/3998) [#3741](https://github.com/apify/crawlee/issues/3741)
* Fix repeated Storage.open() using the legacy idOrName parameter ([#3808](https://github.com/apify/crawlee/issues/3808)) ([43effa1](https://github.com/apify/crawlee/commit/43effa186da09d480a7891d84cc4a75129847531)), closes [#3792](https://github.com/apify/crawlee/issues/3792)
* **fs-storage:** honor the configured input key for bare-file reads and purge ([#4118](https://github.com/apify/crawlee/issues/4118)) ([10a49f1](https://github.com/apify/crawlee/commit/10a49f1b970f30c3a25dd44aedf73068f973def2))
* **fs-storage:** only probe bare INPUT and INPUT.json for run input ([#4120](https://github.com/apify/crawlee/issues/4120)) ([0b2ac45](https://github.com/apify/crawlee/commit/0b2ac45323d7be8d9d3d146d4873cec1cafdc095))
* Rectify inconsistencies in the StorageClient interface family ([#3800](https://github.com/apify/crawlee/issues/3800)) ([a57768b](https://github.com/apify/crawlee/commit/a57768bfad089c6310e368f32275bd076bb5b23c))

### Features

* extend the request lock from `extendTimeout` ([#4041](https://github.com/apify/crawlee/issues/4041)) ([1b31982](https://github.com/apify/crawlee/commit/1b31982541e4cf02e07457812e40accc261dc4f5))
* **fs-storage:** adopt out-of-band key-value files as regular records ([#4128](https://github.com/apify/crawlee/issues/4128)) ([ecc6ea7](https://github.com/apify/crawlee/commit/ecc6ea78551036639f987c4dd1a40f0fd2ea0e88))

### BREAKING CHANGES

* Centralize KVS value semantics in @crawlee/core ([#3774](https://github.com/apify/crawlee/issues/3774))
* Continue public API minimization ([#4036](https://github.com/apify/crawlee/issues/4036))
* Continued public surface minimization ([#4060](https://github.com/apify/crawlee/issues/4060))
* Dissolve @crawlee/memory-storage into @crawlee/core ([#3802](https://github.com/apify/crawlee/issues/3802))
* move input handling to the Apify SDK ([#4155](https://github.com/apify/crawlee/issues/4155))
* Move status message handling from StorageClient to the event system ([#3818](https://github.com/apify/crawlee/issues/3818))
* **fs-storage:** only probe bare INPUT and INPUT.json for run input ([#4120](https://github.com/apify/crawlee/issues/4120))
* Privatize unintentionally exposed internals ([#3893](https://github.com/apify/crawlee/issues/3893))
* Remove unnecessary parameters to storage frontend constructors ([#3880](https://github.com/apify/crawlee/issues/3880))
* Rename `StorageClient` to `StorageBackend` ([#3825](https://github.com/apify/crawlee/issues/3825))
* Rewrite the FilesystemStorageClient to use apify/crawlee-storage ([#3762](https://github.com/apify/crawlee/issues/3762))
* Split MemoryStorage into FileSystemStorageClient and MemoryStorageClient ([#3740](https://github.com/apify/crawlee/issues/3740))
* unify argument validation to zod ([#3935](https://github.com/apify/crawlee/issues/3935))
* use native private class fields and remove underscore prefixes ([#3980](https://github.com/apify/crawlee/issues/3980))
