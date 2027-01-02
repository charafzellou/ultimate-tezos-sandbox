# Ultimate Tezos Sandbox

A local Tezos smart contract development sandbox for Docker: a Flextesa node and a Better Call Dev explorer, with starter templates for LIGO (CameLIGO) and Archetype.

## Status

The templates date from 2023 and target the Nairobi protocol. Later Dependabot updates changed dependency files only.

## What runs

| Service | Image | Host port |
|---|---|---|
| Tezos node (`nairobibox`, 3 second blocks) | `oxheadalpha/flextesa:20230901` | 20000 |
| Better Call Dev web UI | `ghcr.io/baking-bad/bcdhub-gui:4.7.0` | 8000 |
| Better Call Dev API | `ghcr.io/baking-bad/bcdhub-api:4.7.0` | 14000 |
| Better Call Dev indexer | `ghcr.io/baking-bad/bcdhub-indexer:4.7.0` | none |
| PostgreSQL | `postgres:15.4-alpine` | none |
| pgAdmin | `dpage/pgadmin4:7.6` | `PGADMIN_PORT` (8080 in `.env.dist`) |

The Better Call Dev tag comes from `BCD_TAG` in `.env`. All images are forced to `linux/amd64`, so ARM machines run them under emulation.

## Requirements

Docker with the `docker-compose` command, Make, and Node.js 18 (`.nvmrc` pins 18.17.1) with Corepack for the templates. LIGO commands run in the `ligolang/ligo:0.72.0` container, so a local LIGO install is not needed.

## Start the sandbox

```bash
cp .env.dist .env
make sandbox-pull
make sandbox-start
```

`.env` is required. `make sandbox-start` ends by opening http://localhost:8000/ with `open` on macOS and `xdg-open` elsewhere.

Stop with `make sandbox-stop`, or remove the containers with `make sandbox-down`.

The values in `.env.dist` are placeholders for local use. Do not expose these ports to a network you do not trust.

## Templates

Each template lives in its own folder and can be used from there after `yarn install`.

The LIGO deploy script (`npm run deploy`) sends to `http://localhost:20000` and needs `ADMIN_PRK` and `ADMIN_ADDRESS` in the root `.env`; it stops and names the variable if one is missing. On the sandbox, `nairobibox info` inside the Flextesa container prints funded accounts. `scripts/accounts.ts` reads optional test accounts from the `SANDBOX_*` and `GHOSTNET_*` variables listed in `.env.dist`.

| Folder | Contract | Commands (run inside the folder) |
|---|---|---|
| `ligo-template/` | Counter with `Increment`, `Decrement` and `Reset` | see below |
| `archetype-template/` | `helloworld.arl`, a set of variables of different types with entrypoints to change them | `npm run compile`, `npm run gen-binding`, `npm run test`, `npm run deploy` |

Before the first Archetype command, run `npx completium-cli init` in the template folder. Completium then points to the public Ghostnet network, so run `npx completium-cli set endpoint http://localhost:20000` before `npm run deploy` to deploy to the sandbox. The Archetype test uses `http://localhost:20000` by itself.

For LIGO, compile from the template folder:

```bash
cd ligo-template
docker run --platform linux/amd64 --rm -v "$PWD":"$PWD" -w "$PWD" ligolang/ligo:0.72.0 \
  compile contract contracts/main.mligo -e main --protocol nairobi --output-file compiled/main.tz
```

To run the LIGO tests from the template folder: `make -f ../Makefile ligo-test`.

`make init-ligo` or `make init-archetype` turns the repository into a single-template project: it moves that template to the root, creates `.env` from `.env.dist` if there is none, installs dependencies and starts the sandbox. It deletes the other template folder, so use it only on your own copy. After it, the Archetype project can also use `make archetype-compile`, `archetype-genbinding`, `archetype-test` and `archetype-deploy`.

## Security

Earlier commits of this repository contain secret keys in `ligo-template/scripts/accounts.ts`. Treat those accounts as public and never send funds to them. Put keys in `.env`, which Git ignores.

## Licence

[GNU Affero General Public License v3.0](LICENSE). The author asks that copies and forks cite [Charaf ZELLOU](https://linkedin.com/in/charafzellou/) and [ultimate-tezos-sandbox](https://github.com/charafzellou/ultimate-tezos-sandbox).
