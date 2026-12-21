import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'src/**/*', '*.ts', '*.tsx', 'server/**/*'],
  },
  firebaseRulesPlugin.configs['flat/recommended'],
];
