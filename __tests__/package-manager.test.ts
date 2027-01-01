import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = resolve(__dirname, '..');
const PKG_PATH = resolve(ROOT, 'package.json');
const CI_WORKFLOW_PATH = resolve(ROOT, '.github/workflows/ci.yml');

function readPkg(): {
  packageManager?: string;
  allowScripts?: Record<string, boolean>;
  resolutions?: Record<string, unknown>;
  overrides?: Record<string, unknown>;
} {
  return JSON.parse(readFileSync(PKG_PATH, 'utf-8'));
}

/**
 * The project must have exactly one package manager.
 *
 * It previously had three stories at once: the README told developers to run
 * `yarn install`, `packageManager` named yarn 1.22, `.yarnrc.yml` and `.yarn/`
 * were Yarn Berry artifacts, and CI plus the git hooks used npm. Two committed
 * lockfiles meant a developer following the README installed a different tree
 * from the one CI validated, and Dependabot scanned both manifests and so
 * reported every advisory twice.
 */
describe('package manager', () => {
  it('commits exactly one lockfile', () => {
    expect(existsSync(resolve(ROOT, 'package-lock.json'))).toBe(true);
    expect(existsSync(resolve(ROOT, 'yarn.lock'))).toBe(false);
    expect(existsSync(resolve(ROOT, 'pnpm-lock.yaml'))).toBe(false);
  });

  it('has no yarn configuration left behind', () => {
    expect(existsSync(resolve(ROOT, '.yarnrc.yml'))).toBe(false);
    expect(existsSync(resolve(ROOT, '.yarnrc'))).toBe(false);
    expect(existsSync(resolve(ROOT, '.yarn'))).toBe(false);
  });

  it('declares npm as the package manager', () => {
    expect(readPkg().packageManager).toMatch(/^npm@\d+\.\d+\.\d+/);
  });

  it('installs with npm in CI, matching the declared manager', () => {
    const workflow = readFileSync(CI_WORKFLOW_PATH, 'utf-8');
    expect(workflow).toContain('npm ci');
    expect(workflow).not.toMatch(/^\s*run:\s*yarn\b/m);
  });

  it('reviews install scripts for every platform and limits approvals to locked versions', () => {
    // npm checks the current platform. Include the other platforms in the lockfile too.
    const { packages } = JSON.parse(readFileSync(resolve(ROOT, 'package-lock.json'), 'utf8'));
    const decisions = readPkg().allowScripts ?? {};
    const reviewed = new Set<string>();
    for (const path of Object.keys(packages)) {
      const entry = packages[path];
      if (!path || !entry.hasInstallScript) continue;
      const name = entry.name ?? path.split('node_modules/').at(-1);
      const exact = `${name}@${entry.version}`;
      if (decisions[name] === false) reviewed.add(name);
      else {
        expect(decisions).toHaveProperty([exact], true);
        reviewed.add(exact);
      }
    }
    expect(Object.keys(decisions).sort()).toEqual([...reviewed].sort());
    expect(readFileSync(resolve(ROOT, '.npmrc'), 'utf8')).toMatch(/^strict-allow-scripts=true$/m);
  });

  it('runs the browser matrix on the pinned image matching the locked Playwright release', () => {
    const lock = JSON.parse(readFileSync(resolve(ROOT, 'package-lock.json'), 'utf8'));
    const version = lock.packages['node_modules/@playwright/test'].version;
    const workflow = readFileSync(CI_WORKFLOW_PATH, 'utf8');
    const image = workflow.match(
      /image:\s*mcr\.microsoft\.com\/playwright:v([\d.]+)-noble@sha256:[a-f0-9]{64}\s*$/m,
    );
    expect(image?.[1]).toBe(version);
  });

  it('has no yarn-only resolutions field', () => {
    // npm ignores `resolutions` entirely. Keeping it alongside `overrides`
    // meant maintaining two lists of the same pins that could silently
    // disagree, with only one of them taking effect.
    expect(readPkg().resolutions).toBeUndefined();
    expect(readPkg().overrides).toBeDefined();
  });

  it('documents npm commands rather than yarn', () => {
    const readme = readFileSync(resolve(ROOT, 'README.md'), 'utf-8');
    expect(readme).not.toMatch(/\byarn\b/i);
  });
});
