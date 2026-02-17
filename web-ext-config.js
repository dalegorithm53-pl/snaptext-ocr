module.exports = {
  sourceDir: './dist/firefox',
  artifactsDir: './dist/web-ext-artifacts',
  run: {
    firefox: 'firefox',
    startUrl: ['https://example.com'],
    browserConsole: true,
  },
  build: {
    overwriteDest: true,
  },
};
