import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import { globby } from 'globby';
import ts from 'typescript-v5';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const formatHost = {
    getCanonicalFileName: (fileName) => fileName,
    getCurrentDirectory: () => rootDir,
    getNewLine: () => '\n',
};

function assertNoDiagnostics(diagnostics, label) {
    if (diagnostics.length > 0) {
        console.error(`TypeScript ${ts.version} ${label} failed with ${diagnostics.length} error(s):`);
        console.error(ts.formatDiagnosticsWithColorAndContext(diagnostics, formatHost));
        process.exit(1);
    }
}

const dtsFiles = (await globby('packages/*/dist/**/*.d.ts', { cwd: rootDir, absolute: true })).sort();
if (dtsFiles.length === 0) {
    console.error('No built .d.ts files found under packages/*/dist. Run `pnpm build` first.');
    process.exit(1);
}

// 1. Semantically and syntactically check every emitted .d.ts file in packages/*/dist under TypeScript 5.9.
const dtsProgram = ts.createProgram(dtsFiles, {
    module: ts.ModuleKind.NodeNext,
    moduleResolution: ts.ModuleResolutionKind.NodeNext,
    target: ts.ScriptTarget.ES2022,
    lib: [
        'lib.es2023.d.ts',
        'lib.es2024.d.ts',
        'lib.dom.d.ts',
        'lib.dom.asynciterable.d.ts',
        'lib.esnext.disposable.d.ts',
    ],
    types: ['node'],
    strict: true,
    noEmit: true,
});

const dtsFileSet = new Set(dtsFiles.map((f) => resolve(f)));
const dtsDiagnostics = [];

for (const sourceFile of dtsProgram.getSourceFiles()) {
    if (!dtsFileSet.has(resolve(sourceFile.fileName))) {
        continue;
    }
    dtsDiagnostics.push(
        ...dtsProgram.getSyntacticDiagnostics(sourceFile),
        ...dtsProgram.getSemanticDiagnostics(sourceFile),
    );
}

assertNoDiagnostics(dtsDiagnostics, '.d.ts check');

// 2. Verify both ESM (.mts) and CJS (.cts require(esm)) consumers can import all public packages under TypeScript 5.9.
const pkgJsonPaths = (await globby('packages/*/package.json', { cwd: rootDir, absolute: true })).sort();
const publicPackages = [];

for (const pkgJsonPath of pkgJsonPaths) {
    const pkg = JSON.parse(readFileSync(pkgJsonPath, 'utf8'));
    if (pkg.private) continue;
    const hasTypes = Boolean(pkg.types || pkg.exports?.['.']?.types || typeof pkg.exports?.['.'] === 'string');
    if (hasTypes && !['@crawlee/cli', '@crawlee/templates', '@crawlee/upgrade'].includes(pkg.name)) {
        publicPackages.push(pkg.name);
    }
}

const consumerRoot = mkdtempSync(join(rootDir, '.ts59-consumer-'));
try {
    const esmLines = publicPackages.map((name, idx) => `import * as pkg_${idx} from '${name}';\nvoid pkg_${idx};`);
    const cjsLines = publicPackages.map((name, idx) => `import pkg_${idx} = require('${name}');\nvoid pkg_${idx};`);

    const esmEntry = join(consumerRoot, 'consumer.mts');
    const cjsEntry = join(consumerRoot, 'consumer.cts');
    writeFileSync(esmEntry, `${esmLines.join('\n')}\n`);
    writeFileSync(cjsEntry, `${cjsLines.join('\n')}\n`);

    const consumerProgram = ts.createProgram([esmEntry, cjsEntry], {
        module: ts.ModuleKind.NodeNext,
        moduleResolution: ts.ModuleResolutionKind.NodeNext,
        target: ts.ScriptTarget.ES2023,
        lib: ['lib.es2023.d.ts', 'lib.dom.d.ts'],
        types: ['node'],
        strict: true,
        skipLibCheck: true,
        noEmit: true,
    });

    const consumerDiagnostics = [
        ...consumerProgram.getSyntacticDiagnostics(),
        ...consumerProgram.getSemanticDiagnostics(),
    ];
    assertNoDiagnostics(consumerDiagnostics, 'ESM/CJS consumer check');
} finally {
    rmSync(consumerRoot, { recursive: true, force: true });
}

console.log(
    `Verified ${dtsFiles.length} .d.ts files and ${publicPackages.length} public packages (ESM + CJS) with TypeScript ${ts.version}.`,
);
