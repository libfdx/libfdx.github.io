import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const [builtSamples, site] = process.argv.slice(2);
const publishedSamples = join(site, 'samples');
const revision = readFileSync(join(site, 'last-verified-snapshot.txt'), 'utf8').trim();
const version = readFileSync(join(site, 'project-generator/libfdx-version.txt'), 'utf8').trim();
if (!/^[0-9a-f]{40}$/.test(revision) || !version) {
    throw new Error('Expected the checked-out libFDX commit and the staged generator version');
}

const link = `<a class="libfdx-revision" href="https://github.com/libfdx/libfdx/commit/${revision}" target="_blank" rel="noopener" title="View libFDX commit ${revision}">libFDX <code>${revision.slice(0, 7)}</code></a>`;

function stampDirectory(path) {
    const input = join(builtSamples, path);
    const output = join(publishedSamples, path);
    const index = join(input, 'index.html');
    if (existsSync(index)) {
        const html = readFileSync(index, 'utf8');
        const container = html.includes('</main>') ? '</main>' : '</body>';
        if (!html.includes('</head>') || !html.includes(container)) {
            throw new Error(`Could not add the libFDX revision to ${index}`);
        }
        const css = relative(output, join(publishedSamples, 'libfdx-revision.css')).split(sep).join('/');
        const page = html.replace('</head>', `<link rel="stylesheet" href="${css}">\n</head>`)
            .replace(container, `${link}\n${container}`);
        writeFileSync(join(output, 'index.html'), page);
        writeFileSync(join(output, 'libfdx-commit.txt'), revision + '\n');
        writeFileSync(join(output, 'libfdx-version.txt'), version + '\n');
    }
    for (const child of readdirSync(input, { withFileTypes: true })) {
        if (child.isDirectory() && child.name !== 'assets' && child.name !== 'scripts') {
            stampDirectory(join(path, child.name));
        }
    }
}

if (existsSync(builtSamples)) {
    stampDirectory('');
}
