import { requireEnv } from './env';

type AccountsConf = {
    [key: string]: Accounts;
};

export type Accounts = {
    [key: string]: Account;
};

export type Account = {
    pkh: string;
    sk?: string;
};

// These accounts are used by deploy scripts and integration tests.
// Secret keys never live in the repository: they are read from the environment
// (see .env.dist) and only when an account is actually used.

const fromEnv = (prefix: string): Account => ({
    get pkh() {
        return requireEnv(`${prefix}_ADDRESS`);
    },
    get sk() {
        return requireEnv(`${prefix}_SK`);
    },
});

const accounts: AccountsConf = {
    sandbox: {
        admin: fromEnv('SANDBOX_ADMIN'),
        artco: fromEnv('SANDBOX_ARTCO'),
        creator: fromEnv('SANDBOX_CREATOR'),
        user: fromEnv('SANDBOX_USER'),
    },
    ghostnet: {
        admin: fromEnv('GHOSTNET_ADMIN'),
        artco: fromEnv('GHOSTNET_ARTCO'),
        user: fromEnv('GHOSTNET_USER'),
    },
    mainnet: {
        artco: {
            pkh: "tz1VA3gHrGZpSCcSzZ7M2tbdvku6Uo3et1EY",
        },
    },
};

export default (network: string): Accounts => accounts[network];
