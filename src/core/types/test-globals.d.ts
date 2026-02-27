// Test environment shims to avoid TS errors in *.test.tsx files during app build
// These are lightweight declarations to satisfy the type checker only.

declare let describe: unknown;
declare let it: unknown;
declare let expect: unknown;
declare let jest: unknown;

declare module '@testing-library/react' {
  export const render: unknown;
  export const screen: unknown;
  export const fireEvent: unknown;
  export const waitFor: unknown;
}
