/** Sections of the DS showcase (?section= in the URL). */
export const DS_SECTIONS = ['components', 'foundations'] as const;
export type DsSection = (typeof DS_SECTIONS)[number];
