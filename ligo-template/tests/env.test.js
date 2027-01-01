// Run from ligo-template/ after `yarn install`: node --test tests/env.test.js
const { test, after } = require('node:test');
const assert = require('node:assert');
const { execFileSync, spawnSync } = require('node:child_process');
const { randomBytes } = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const template = path.join(__dirname, '..');
const tsNode = require.resolve('ts-node/dist/bin.js', { paths: [template] });

// Copy the template to an empty place so that no real .env is picked up.
const created = [];
after(() => created.forEach((dir) => fs.rmSync(dir, { recursive: true, force: true })));

function sandbox() {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ligo-'));
    created.push(dir);
    const project = path.join(dir, 'repo', 'ligo-template');
    fs.cpSync(template, project, {
        recursive: true,
        filter: (src) => !['node_modules', '.env'].includes(path.basename(src)),
    });
    fs.symlinkSync(path.join(template, 'node_modules'), path.join(project, 'node_modules'));
    return project;
}

function run(project, args, env = {}) {
    return spawnSync(process.execPath, [tsNode, ...args], {
        cwd: project,
        env: { PATH: process.env.PATH, ...env },
        encoding: 'utf8',
        timeout: 60000,
    });
}

const printAdmin = ['-e', "const a = require('./scripts/accounts').default('sandbox').admin; console.log(a.pkh, a.sk)"];

test('no secret key is tracked', () => {
    const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: template, encoding: 'utf8' }).split('\0');
    const leaking = tracked.filter((f) => f && fs.existsSync(path.join(template, f))
        && /edsk[1-9A-HJ-NP-Za-km-z]{50}/.test(fs.readFileSync(path.join(template, f), 'utf8')));
    assert.deepStrictEqual(leaking, []);
});

test('deploy script names the missing variable and stops', () => {
    const result = run(sandbox(), ['scripts/main.deploy.ts']);
    assert.notStrictEqual(result.status, 0);
    assert.match(result.stderr, /Missing environment variable ADMIN_PRK/);
});

test('accounts are read from the environment', () => {
    const value = randomBytes(8).toString('hex');
    const result = run(sandbox(), printAdmin, { SANDBOX_ADMIN_ADDRESS: `tz1-${value}`, SANDBOX_ADMIN_SK: `sk-${value}` });
    assert.strictEqual(result.stdout.trim(), `tz1-${value} sk-${value}`, result.stderr);
});

for (const [name, envDir] of [['beside the template folder', '..'], ['at the project root', '.']]) {
    test(`.env is found ${name}`, () => {
        const project = sandbox();
        fs.writeFileSync(path.join(project, envDir, '.env'), 'SANDBOX_ADMIN_ADDRESS=a\nSANDBOX_ADMIN_SK=b\n');
        const result = run(project, ['-e', `require('./scripts/env'); ${printAdmin[1]}`]);
        assert.strictEqual(result.stdout.trim(), 'a b', result.stderr);
    });
}
