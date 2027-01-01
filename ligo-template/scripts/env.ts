import * as dotenv from 'dotenv';
import { existsSync } from 'fs';
import { resolve } from 'path';

// .env sits at the project root: one level up after `make init-ligo`,
// two levels up while the template still lives in ligo-template/.
const envFile = ['../.env', '../../.env'].map((p) => resolve(__dirname, p)).find(existsSync);
if (envFile) dotenv.config({ path: envFile });

export const requireEnv = (name: string): string => {
    const value = process.env[name];
    if (!value) {
        throw new Error(`Missing environment variable ${name}. Set it in .env (see .env.dist).`);
    }
    return value;
};
