## Express Server Backend

Bridge between Angular Frontend and MYSQL Database

## Install

'npm build'

## Startup

Real DB mode:

- Create admin user:
  - `node createDbUser.js`
- Start backend:
  - `node src/index.js`

Mock mode:

- Create mock credentials:
  - `node createAuthConfig.js`
- Start backend:
  - `node src/indexDev.js`

## REPO

Don't commit node_modules
