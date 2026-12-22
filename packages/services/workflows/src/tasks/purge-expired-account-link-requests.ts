import { z } from 'zod';
import { psql } from '@hive/postgres';
import { defineTask, implementTask } from '../kit.js';

export const PurgeExpiredAccountLinkRequestsTask = defineTask({
  name: 'purgeExpiredAccountLinkRequests',
  schema: z.unknown().optional(),
});

export const task = implementTask(PurgeExpiredAccountLinkRequestsTask, async args => {
  args.logger.debug('purging expired account link requests');
  const result = await args.context.pg.oneFirst(psql`/* purgeExpiredAccountLinkRequests */
      WITH "deleted" AS (
        DELETE FROM "user_identity_link_requests"
        WHERE "expires_at" < NOW() - INTERVAL '1 day'
        RETURNING 1
      )
      SELECT COUNT(*) FROM "deleted";
  `);
  const amount = z.number().parse(result);
  args.logger.debug({ purgedCount: amount }, 'finished purging expired account link requests');
});
