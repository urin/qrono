import { copyFileSync } from 'node:fs'

// types/qrono.d.ts is the single master; the .d.cts copy serves
// CommonJS consumers (require condition) so types are not read as ESM.
copyFileSync('types/qrono.d.ts', 'types/qrono.d.cts')
