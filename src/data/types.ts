export type Lang = 'en' | 'de';

/** A list item. `lead` is printed in bold before `text` (include the space or comma in `text`). */
export interface Bullet {
  lead?: string;
  text: string;
}

/** A date shown to people (`label`) plus the machine-readable form for <time datetime> (`date`, e.g. "2025-07"). */
export interface DateLabel {
  date: string;
  label: string;
}

export interface Job {
  role: string;
  org: string;
  from: DateLabel;
  to: DateLabel | string;
  /** Leave out for no date line. */
  place?: string;
  summary?: string;
  tags?: string[];
  earlier?: boolean;
  bullets: Bullet[];
}

export interface Entry {
  term: string;
  detail: string;
}

/** `level` 6 = native. */
export interface Language extends Entry {
  level: 1 | 2 | 3 | 4 | 5 | 6;
}

export interface Section {
  label: string;
  heading: string;
  menu: string;
}

export type SectionId = 'profile' | 'experience' | 'certifications' | 'skills' | 'more';

export interface Content {
  lang: Lang;

  meta: {
    title: string;
    description: string;
    ogDescription: string;
    ogImageAlt: string;
  };

  ui: {
    langNav: string;
    sectionsNav: string;
    menu: string;
    facts: string;
    expandAll: string;
    collapseAll: string;
    now: string;
    print: string;
    /** Fixed name: the state is in aria-pressed, never in the label. */
    darkMode: string;
  };

  portrait: { alt: string; caption: string; note: string };
  role: string;
  location: string;
  pitch: string;

  facts: {
    guidewireYears: string;
    certifications: string;
    markets: string;
    businessYears: string;
  };

  sections: Record<SectionId, Section>;
  more: { languages: string; education: string; interests: string };

  profile: string[];
  jobs: Job[];
  certNote: { text: string; button: string; hint: string };
  skills: Entry[];
  languages: Language[];
  education: Entry[];
  interests: string;
  footer: { copyright: string; trademark: string };
}
