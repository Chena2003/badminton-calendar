const { execSync } = require('node:child_process');

const script = process.env.WORKERS_CI === '1' ? 'build:worker' : 'build:next';
execSync(`npm run ${script}`, { stdio: 'inherit' });
