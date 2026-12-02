---
'hive': minor
---

Deleting a target, a project or an organization now removes the CDN objects of the deleted targets from S3: schema artifacts, CDN access keys, and app deployment documents and manifests. The workflows service does this in the background, about five minutes after the deletion.

Self-hosters: give the workflows service the same `S3_*` environment variables as the server (and the `S3_MIRROR_*` ones, if you use a mirror) to enable this. Without them the workflows service starts as before and the cleanup jobs wait in the queue until the variables are set.
