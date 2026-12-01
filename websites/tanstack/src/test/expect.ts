import { expect as baseExpect } from "vite-plus/test";
import type { TestingLibraryMatchers } from "@testing-library/jest-dom/matchers";

type DomAssertion<T> = ReturnType<typeof baseExpect<T>> &
  TestingLibraryMatchers<unknown, void> & {
    not: TestingLibraryMatchers<unknown, void>;
    resolves: TestingLibraryMatchers<unknown, Promise<void>>;
    rejects: TestingLibraryMatchers<unknown, Promise<void>>;
  };

export function expect<T>(actual: T, message?: string): DomAssertion<T> {
  return baseExpect(actual, message) as DomAssertion<T>;
}
