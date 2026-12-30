---
'hive': patch
---

Run the AWS Lambda CDN artifact handler on Node.js 26.

If you self-host the `hive-cdn-aws-lambda.zip` release asset, change the runtime of your Lambda
function to `nodejs26.x` when you upgrade, as the bundle now targets Node.js 26.
