/** Runtime configuration. Works in Node (Express) and in a Cloudflare Worker. */

export type Env = Record<string, string | undefined>;

let current: Env = {};

export const configure = (env: Env | undefined) => {
  current = env ?? {};
};

export const getEnv = (key: string): string => (current[key] ?? '').trim();

export const hasEnv = (key: string): boolean => getEnv(key).length > 0;

/** Demo catalogue is opt-in. Real data is the default. */
export const demoEnabled = (): boolean => getEnv('DEMO_DATA').toLowerCase() === 'true';
