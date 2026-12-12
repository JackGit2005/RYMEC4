
import 'i18next'
import type { resources } from './index'

// Keep TypeScript translation keys synchronized with the
// complete runtime resources, including all produce labels.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation'
    resources: typeof resources.en
  }
}
