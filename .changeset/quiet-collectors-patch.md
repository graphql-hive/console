---
'hive': patch
---

Address vulnerabilities in the `otel-collector` image and in service dependencies.

- `otel-collector`: update the OpenTelemetry Collector to 0.167.0, which moves `golang.org/x/net` to 0.65.0 (CVE-2026-97044, CVE-2026-97047). Alpine packages are now upgraded on every image build, which brings in BusyBox 1.38.0-r13 (CVE-2026-38753, CVE-2026-38755, CVE-2026-124747, CVE-2025-60876).
- Update `@fastify/busboy` to 3.2.7 (CVE-2026-124724, CVE-2026-128846, CVE-2026-128842, CVE-2026-128835, CVE-2026-135275) and `minimatch` to 11.0.13 ([GHSA-49wm-jrhm-7jr8](https://github.com/advisories/GHSA-49wm-jrhm-7jr8), [GHSA-2mvf-44v5-7m6v](https://github.com/advisories/GHSA-2mvf-44v5-7m6v)).
