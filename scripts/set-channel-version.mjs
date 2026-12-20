import fs from 'node:fs';

const channel = process.env.RELEASE_CHANNEL;
const runNumber = process.env.GITHUB_RUN_NUMBER;
const runAttempt = process.env.GITHUB_RUN_ATTEMPT || '1';

function resolveChannelVersion(baseVersion, releaseChannel, number, attempt) {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(baseVersion);
  if (!match) throw new Error(`Expected a stable base version, received: ${baseVersion}`);
  if (!['dev', 'hml'].includes(releaseChannel)) {
    throw new Error(`Unsupported release channel: ${releaseChannel}`);
  }
  if (!/^\d+$/.test(number || '') || !/^\d+$/.test(attempt || '')) {
    throw new Error('GitHub run number and attempt must be integers.');
  }

  return `${match[1]}.${match[2]}.${match[3]}-${releaseChannel}.${number}.${attempt}`;
}

if (!channel) throw new Error('RELEASE_CHANNEL is required.');
const rootPackage = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const version = resolveChannelVersion(rootPackage.version, channel, runNumber, runAttempt);
const packageFiles = ['package.json', 'libs/vyracare-ui/package.json', 'package-lock.json'];

for (const filePath of packageFiles) {
  const file = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  file.version = version;
  if (filePath === 'package-lock.json' && file.packages?.['']) {
    file.packages[''].version = version;
  }
  fs.writeFileSync(filePath, `${JSON.stringify(file, null, 2)}\n`);
}

console.log(version);