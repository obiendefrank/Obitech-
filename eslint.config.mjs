import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'public/**/*', 'node_modules/**/*', 'vendor/**/*']
  },
  firebaseRulesPlugin.configs['flat/recommended']
];
