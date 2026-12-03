import { definitions, pack } from './pack.mjs'
for (const e of await definitions()) await pack(e.id)
