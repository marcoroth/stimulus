// oxlint-disable-next-line typescript/no-explicit-any -- mixin constructors must accept `any[]` arguments
export type Constructor<T> = new (...args: any[]) => T
