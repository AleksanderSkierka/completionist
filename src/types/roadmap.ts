export type RoadmapPriority =
  | "low"
  | "normal"
  | "high"
  | "critical";

export interface RoadmapStage {
  id: string;
  title: string;
  description: string;
  priority: RoadmapPriority;
  achievementIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Roadmap {
  stages: RoadmapStage[];
  updatedAt: string;
}

export interface RoadmapStageInput {
  title: string;
  description: string;
  priority: RoadmapPriority;
  achievementIds: string[];
}

export interface RoadmapProgress {
  total: number;
  completed: number;
  remaining: number;
  percentage: number;
  isCompleted: boolean;
}

export const ROADMAP_PRIORITIES: {
  value: RoadmapPriority;
  label: string;
}[] = [
  {
    value: "low",
    label: "Niski",
  },
  {
    value: "normal",
    label: "Normalny",
  },
  {
    value: "high",
    label: "Wysoki",
  },
  {
    value: "critical",
    label: "Krytyczny",
  },
];