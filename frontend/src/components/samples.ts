export interface SampleDataset {
  id: string;
  name: string;
  description: string;
}

/** The three bundled sample statements served by the backend. */
export const SAMPLES: SampleDataset[] = [
  {
    id: "persona_dev",
    name: "Indie developer",
    description: "Cloud bills that crept up, a double-charged tool, a forgotten domain",
  },
  {
    id: "persona_student",
    name: "Student",
    description: "Free trials that turned into paid plans, price rises on games and study apps",
  },
  {
    id: "persona_freelancer",
    name: "Freelancer",
    description: "Uneven income with a lot of monthly software and a coworking desk",
  },
];

export function sampleName(id: string): string | null {
  return SAMPLES.find((s) => s.id === id)?.name ?? null;
}
