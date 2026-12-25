import { FlatCompat } from '@eslint/eslintrc';
import prettier from 'eslint-config-prettier/flat';

// eslint-config-next 15 still exports a legacy config.
const compat = new FlatCompat({ baseDirectory: import.meta.dirname });

export default [
  { files: ['src/**/*.{js,jsx,ts,tsx}'] },
  ...compat.extends('next/core-web-vitals'),
  prettier,
];
