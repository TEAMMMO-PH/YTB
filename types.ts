export interface VideoSegment {
  id: number;
  title: string;
}

export interface ViralPlan {
  title: string;
  hook: string;
  content: string;
}

export enum GeminiAction {
  COPYRIGHT = 'COPYRIGHT',
  IDEAS = 'IDEAS',
  VIRAL_PLAN = 'VIRAL_PLAN',
  REWRITE = 'REWRITE',
}