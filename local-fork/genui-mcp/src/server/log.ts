export function log(message: string): void {
  process.stderr.write(`[genui] ${message}\n`);
}
