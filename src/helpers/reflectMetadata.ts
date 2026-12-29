import { INJECT_ALL_SYMBOL, OPTIONAL_SYMBOL } from "../symbols";
import { AbstractConstructor } from "../types";

export function getOwnParamTypes(
  target: AbstractConstructor,
  decorator: string,
): unknown[] {
  const params = Reflect.getOwnMetadata("design:paramtypes", target);
  if (params === undefined)
    throw new Error(
      `[${target.name}] @${decorator}() requires constructor metadata. Enable emitDecoratorMetadata.`,
    );
  return params;
}

export function getOptionalParams(paramTypes: unknown[]): readonly number[] {
  return Reflect.getOwnMetadata(OPTIONAL_SYMBOL, paramTypes) ?? [];
}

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
