---
'hive': patch
---

Typecheck the Pulumi program with TypeScript 7 and stop installing TypeScript 6 for it. Pulumi now runs the program with tsx instead of ts-node. This only changes deployment tooling and has no runtime impact.
