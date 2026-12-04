---
'hive': minor
---

Deleting a target, a project or an organization now removes the CDN objects of the deleted targets from S3: schema artifacts, CDN access keys, and app deployment documents and manifests. The workflows service does this in the background, about five minutes after the deletion.

Self-hosters: give the workflows service the same `S3_*` environment variables as the server (and the `S3_MIRROR_*` ones, if you use a mirror) to enable this. Without them the workflows service starts as before and the cleanup jobs wait in the queue until the variables are set. On Docker Compose the workflows service now has `stop_grace_period: 60s`, because a cleanup run can take up to 45 seconds; add it if you maintain your own compose file.
