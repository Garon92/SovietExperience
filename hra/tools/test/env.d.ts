// Zkoušky veci a vyroba běží v Node; typy celého Node kvůli jedné proměnné netaháme.
declare const process: {
  exit(kod?: number): never;
  exitCode?: number;
  argv: string[];
  env: Record<string, string | undefined>;
  stdout: { write(t: string): void };
  /** mikrosekundy práce procesoru */ cpuUsage(): { user: number; system: number };
};
declare module 'node:fs' {
  const fs: {
    readFileSync(p: string, k?: string): any;
    readdirSync(p: string, o: { withFileTypes: true }): { name: string; isDirectory(): boolean }[];
  };
  export default fs;
}
