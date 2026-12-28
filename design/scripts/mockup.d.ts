import type { Server } from 'node:http';

/** Serve one local review with its sibling decisions file. Close the server when done. */
export declare function startMockupServer(
  path: string,
  options?: { frameAncestor?: string; port?: number },
): Promise<Server>;
