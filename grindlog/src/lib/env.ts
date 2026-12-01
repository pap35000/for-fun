/**
 * True in the build published as a claude.ai page (npm run build:artifact).
 * That page runs in a sandbox where file downloads and printing are blocked
 * and only simple URL hashes survive a reload.
 */
export const IN_ARTIFACT = import.meta.env.VITE_ARTIFACT === '1';
