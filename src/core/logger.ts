export interface Logger {
  log(message: string, ...args: unknown[]): void
  warn(message: string, ...args: unknown[]): void
  error(message: string, ...args: unknown[]): void
  groupCollapsed(groupTitle?: string, ...args: unknown[]): void
  groupEnd(): void
}
