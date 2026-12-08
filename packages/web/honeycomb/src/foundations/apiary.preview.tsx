import { createPreview, type NavPath } from 'react-foundry';
import { SdlDiff, SdlViewer } from '@graphql-hive/apiary/components';
import { usersSdlAfter, usersSdlBefore } from '../fixtures/sdl';
import { foundationsStyles } from './foundations.css';

export const nav: NavPath = 'Foundations/Apiary';

export const Viewer = createPreview({
  label: 'SdlViewer',
  render: () => (
    <div className={foundationsStyles.page}>
      <SdlViewer sdl={usersSdlBefore} frame="bordered" height={480} />
    </div>
  ),
});

export const Diff = createPreview({
  label: 'SdlDiff',
  controls: {
    full: { type: 'boolean', default: false },
  },
  render: values => (
    <div className={foundationsStyles.page}>
      <SdlDiff
        before={usersSdlBefore}
        after={usersSdlAfter}
        view={values.full ? 'full' : 'diff'}
        frame="bordered"
        height={480}
      />
    </div>
  ),
});
