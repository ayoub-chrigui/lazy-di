import { INJECT_ALL_SYMBOL } from "../symbols";
import { AbstractConstructor } from "../types";

export function getCollectionTokens(
  paramTypes: unknown[],
): Partial<Record<number, AbstractConstructor>> {
  return Reflect.getOwnMetadata(INJECT_ALL_SYMBOL, paramTypes) ?? {};
}

export const ensureReflectMetadataIsLoaded = () => {
  if (typeof Reflect.getMetadata !== "function")
    throw new Error(
      "reflect-metadata is not loaded. Import it at the entry point of your application before anything else.",
    );
};
