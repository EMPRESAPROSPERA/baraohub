// Test environment shims to avoid TS errors in *.test.tsx files during app build
// These are lightweight declarations to satisfy the type checker only.

declare var describe: any;
declare var it: any;
declare var expect: any;
declare var jest: any;

declare module '@testing-library/react' {
  export const render: any;
  export const screen: any;
  export const fireEvent: any;
  export const waitFor: any;
}
