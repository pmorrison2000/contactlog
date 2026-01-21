module.exports = {
  ignoreFiles: [
    'tests/**',
    'docs/**',
    'dist/**',
    '.git/**',
    '.gitignore',
    '.web-ext-config.json',
    'web-ext-config.js',
    'web-ext-config.cjs',
    'node_modules/**',
    'package.json',
    'package-lock.json',
    'README.md',
    'icons/generate-icons.sh',
    'icons/create_icons.py'
  ],
  build: {
    overwriteDest: true
  }
};
