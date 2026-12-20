import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const rootDir = process.cwd();
const rootPackagePath = path.join(rootDir, 'package.json');
const libPackagePath = path.join(rootDir, 'libs', 'vyracare-ui', 'package.json');
const lockfilePath = path.join(rootDir, 'package-lock.json');

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function writeJson(filePath, data) {
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`);
}

function parseVersion(version) {
  const match = /^(\d+)\.(\d+)\.(\d+)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/.exec(version);
  if (!match) {
    throw new Error(`Unsupported version format: ${version}`);
  }

  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
  };
}

function bumpVersion(version, commitMessage) {
  const { major, minor, patch } = parseVersion(version);
  // Merge commits use a generated first line and carry the PR title below it.
  const lines = commitMessage.split(/\r?\n/).map((line) => line.trim().toLowerCase());
  const normalizedMessage = lines.find((line) => /^(chore|feat|fix)(?:\b|\(|:)/.test(line)) || '';

  if (normalizedMessage.startsWith('chore')) {
    return `${major + 1}.0.0`;
  }

  if (normalizedMessage.startsWith('feat')) {
    return `${major}.${minor + 1}.0`;
  }

  if (normalizedMessage.startsWith('fix')) {
    return `${major}.${minor}.${patch + 1}`;
  }

  throw new Error(
    `Unsupported commit type for automatic version bump: "${commitMessage}". Use chore, feat or fix.`,
  );
}

function resolveCommitMessage() {
  if (process.env.COMMIT_MESSAGE?.trim()) {
    return process.env.COMMIT_MESSAGE.trim();
  }

  return execSync('git log -1 --pretty=%s', {
    cwd: rootDir,
    encoding: 'utf8',
  }).trim();
}

const rootPackage = readJson(rootPackagePath);
const commitMessage = resolveCommitMessage();
const baseVersion = process.env.BASE_VERSION?.trim() || rootPackage.version;
const nextVersion = bumpVersion(baseVersion, commitMessage);

rootPackage.version = nextVersion;
writeJson(rootPackagePath, rootPackage);

const libPackage = readJson(libPackagePath);
libPackage.version = nextVersion;
writeJson(libPackagePath, libPackage);

const lockfile = readJson(lockfilePath);
lockfile.version = nextVersion;

if (lockfile.packages?.['']) {
  lockfile.packages[''].version = nextVersion;
}

writeJson(lockfilePath, lockfile);

console.log(nextVersion);
