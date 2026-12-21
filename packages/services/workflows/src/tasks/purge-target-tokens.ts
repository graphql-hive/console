import { z } from 'zod';
import { defineTask, implementTask } from '../kit.js';

const targetTokenCachePrefix = 'bentocache:target-tokens';

export const PurgeTargetTokensTask = defineTask({
  name: 'purgeTargetTokens',
  schema: z.object({
    tokens: z.array(z.string()),
  }),
});

export const task = implementTask(PurgeTargetTokensTask, async args => {
  const tokens = [...new Set(args.input.tokens)];
  if (tokens.length === 0) {
    return;
  }

  // One command per key: the cache keys are in different Redis Cluster slots, where ioredis
  // rejects a pipeline across them.
  await Promise.all(
    tokens.map(token => args.context.redis.unlink(`${targetTokenCachePrefix}:${token}`)),
  );

  args.logger.debug({ purgedCount: tokens.length }, 'purged target tokens from the L2 cache');
});
