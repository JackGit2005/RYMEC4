/** Sections of the Help & Learn page (linked as /help?topic=…, also by the voice assistant). */
export const HELP_TOPICS = ['start', 'pages', 'terms', 'voice'] as const
export type HelpTopic = (typeof HELP_TOPICS)[number]
