export type MapProvider = "mapgenie";

export interface GameMapInput {
  name: string;
  url: string;
  group: string;
  description: string;
  height: number;
}

export interface GameMap extends GameMapInput {
  id: string;
  provider: MapProvider;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export type GameMapDocument = Omit<GameMap, "id">;

export const MAP_HEIGHT_OPTIONS = [
  { value: 500, label: "500 px – kompaktowa" },
  { value: 800, label: "800 px – standardowa" },
  { value: 1000, label: "1000 px – duża" },
  { value: 1200, label: "1200 px – bardzo duża" },
];

export const DEFAULT_MAP_INPUT: GameMapInput = {
  name: "",
  url: "",
  group: "",
  description: "",
  height: 800,
};