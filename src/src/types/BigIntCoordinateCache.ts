export type BigIntCoordinateCache<Value> = {
  clear(): void;
  delete(x: bigint, y: bigint): boolean;
  get(x: bigint, y: bigint): Value | undefined;
  has(x: bigint, y: bigint): boolean;
  set(x: bigint, y: bigint, value: Value): void;
  getOrCreate(x: bigint, y: bigint, create: () => Value): Value;
  size(): number;
};
