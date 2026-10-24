// Security baseline: https://nodejs.org/en/blog/vulnerability/october-2026-security-releases
const supported = (version) => {
  const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  return !!m && +m[1] === 24 && (+m[2] > 22 || (+m[2] === 22 && +m[3] >= 1));
};
if (require.main === module && !supported(process.versions.node)) {
  console.error(`Unsupported Node.js ${process.versions.node}; requires >=24.22.1 <25. Run nvm install && nvm use, or rebuild the Docker image.`);
  process.exitCode = 1;
}
module.exports = { supported };
