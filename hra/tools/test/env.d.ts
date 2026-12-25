// Zkoušky veci a vyroba běží v Node; typy celého Node kvůli jedné proměnné netaháme.
declare const process: {
  exit(kod?: number): never;
  exitCode?: number;
  argv: string[];
  env: Record<string, string | undefined>;
  stdout: { write(t: string): void };
};
