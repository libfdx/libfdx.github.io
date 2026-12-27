import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const [builtSamples, site, playgroundSamples] = process.argv.slice(2);
const publishedSamples = join(site, 'samples');
const revision = readFileSync(join(site, 'last-verified-snapshot.txt'), 'utf8').trim();
const playgroundRevision = readFileSync(join(site, 'last-verified-playground.txt'), 'utf8').trim();
const version = readFileSync(join(site, 'project-generator/libfdx-version.txt'), 'utf8').trim();
if (!/^[0-9a-f]{40}$/.test(revision) || !version) {
    throw new Error('Expected the checked-out libFDX commit and the staged generator version');
}

if (!/^[0-9a-f]{40}$/.test(playgroundRevision) || !existsSync(playgroundSamples)) {
    throw new Error('Expected the checked-out FDX Playground commit and its staged samples');
}

function commitLink(repository, label, sha, className) {
    return `<a class="${className}" href="https://github.com/libfdx/${repository}/commit/${sha}" target="_blank" rel="noopener" title="View ${label} commit ${sha}">${label} <code>${sha.slice(0, 7)}</code></a>`;
}

// Keep libFDX first so the web backend can read its link for diagnostic reports.
const framework = commitLink('libfdx', 'libFDX', revision, 'libfdx-revision');
const playground = commitLink('fdx-playground', 'Playground', playgroundRevision, 'libfdx-revision playground-revision');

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
        const fromPlayground = existsSync(join(playgroundSamples, path, 'index.html'));
        const links = fromPlayground ? `${framework}\n${playground}` : framework;
        const page = html.replace('</head>', `<link rel="stylesheet" href="${css}">\n</head>`)
            .replace(container, `${links}\n${container}`);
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
