export default [{
  ignores: ['node_modules/**','coverage/**','dist/**','artifacts/**','.npm-cache/**','.local/**'],
}, {
  files: ['**/*.js'],
  languageOptions: {
    ecmaVersion: 'latest',
    sourceType: 'module',
    globals: Object.fromEntries(['process','console','Buffer','fetch','AbortSignal','setInterval','clearInterval','Response','URL','document','innerWidth'].map(name=>[name,'readonly']))
  },
  rules: {'no-undef':'error','no-unused-vars':['error',{argsIgnorePattern:'^_',caughtErrorsIgnorePattern:'^_'}],'no-unreachable':'error','no-constant-binary-expression':'error'}
},{files:['public/*.js'],languageOptions:{globals:{document:'readonly'}}}];
