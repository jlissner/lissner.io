const INTEGER_TYPES = new Set([
  "integer",
  "bigint",
  "smallint",
  "int",
  "int2",
  "int4",
  "int8",
]);

export function isIntegerColumn(type: string): boolean {
  return INTEGER_TYPES.has(type.trim().toLowerCase());
}
