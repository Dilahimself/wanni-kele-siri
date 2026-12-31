import { defineConfig } from 'vite';
// GitHub Actions වලදී ගබඩාවේ නමින්ම උපපථය හැදෙයි. දේශීයව සාපේක්ෂ පථ.
const repo = process.env.GITHUB_REPOSITORY?.split('/')[1];
const base = process.env.BASE_PATH ?? (process.env.GITHUB_ACTIONS && repo ? (repo.endsWith('.github.io') ? '/' : `/${repo}/`) : './');
export default defineConfig({ base, build: { target: 'es2022', chunkSizeWarningLimit: 1500 } });
