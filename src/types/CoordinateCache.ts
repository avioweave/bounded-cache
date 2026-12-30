export type CoordinateCache<Value> = {
  clear(): void;
  delete(x: number, y: number): boolean;
  get(x: number, y: number): Value | undefined;
  has(x: number, y: number): boolean;
  set(x: number, y: number, value: Value): void;
  getOrCreate(x: number, y: number, create: () => Value): Value;
  size(): number;
};
