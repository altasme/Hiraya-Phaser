export interface PropFrame { x: number; y: number; w: number; h: number; anchor: [number, number] }
export interface Prop { id: string; x: number; y: number; layer: 'sort' | 'decal' }
export interface Landmark { id: string; file: string; x: number; y: number; w: number; h: number; layer: 'sort' | 'decal'; sort_y: number | null }
export interface Character { id: string; file: string; tile: [number, number] }
export interface AmbientZone { id: string; rect_tiles: [number, number, number, number]; texture: string; tint: string; density_per_tile: number }
export interface ArtLayer {
  tile_px: number; size_tiles: [number, number];
  ground: number[][]; overlays: Record<string, number[]>;
  props_atlas: { file: string; frames: Record<string, PropFrame> };
  props: Prop[]; landmarks: Landmark[]; characters: Character[]; ambient_zones: AmbientZone[];
}
export interface TownOverrides { decals: { file: string; x: number; y: number; w: number; h: number }[]; hidden_props: number[] }
export interface MapFile { rows: string[] }
