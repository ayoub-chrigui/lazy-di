import { Constructor } from "../types";
import { getCollectionTokens, getOptionalParams } from "./reflectMetadata";

const UNRESOLVABLE_TOKENS = new Set<unknown>([
  // Primitives
  Object,
  String,
  Number,
  Boolean,
  Symbol,
  BigInt,
  Function,
  // Collections
  Array,
  Map,
  Set,
  WeakMap,
  WeakSet,
  // Other built-ins
  Date,
  RegExp,
  Promise,
  Error,
]);

export function validateParamTypes(target: Constructor): void {
  const paramTypes: unknown[] =
    Reflect.getMetadata("design:paramtypes", target) ?? [];
  const collections = getCollectionTokens(paramTypes);

  for (let i = 0; i < paramTypes.length; i++) {
    const token = paramTypes[i];

    if (collections[i]) {
      if (getOptionalParams(paramTypes).includes(i))
        throw new Error(
          `[${target.name}] @Optional() cannot be combined with @InjectAll() at parameter index ${i}.`,
        );
      if (token !== Array)
        throw new Error(
          `[${target.name}] @InjectAll() requires an array at parameter index ${i}.`,
        );
      continue;
    }

    if (token === undefined) {
      throw new Error(
        `[${target.name}] cannot be registered: parameter at index ${i} has no type metadata.
          This usually means a circular import. Check your imports for cycles.`,
      );
    }

    if (UNRESOLVABLE_TOKENS.has(token)) {
      const tokenName = (token as { name: string }).name;
      throw new Error(
        `[${target.name}] cannot be registered: parameter at index ${i} resolved to '${tokenName}' at runtime.
Interfaces, type aliases, 'any', 'unknown', and primitives are erased by TypeScript — use an abstract class instead.`,
      );
    }
  }
}
