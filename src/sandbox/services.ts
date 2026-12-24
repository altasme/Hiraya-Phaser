// Sandbox context: the live Session's API client (one client for the whole app). Set once by the shell when the sandbox flag is on.
import type { Api } from "../net/api.ts";
export const sandbox: { api: Api } = { api: undefined as unknown as Api };
