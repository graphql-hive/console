import type { ReactElement, ReactNode } from 'react';
import { Link } from '@graphql-hive/honeycomb-primitives';
import { MarginNote } from '../components/layouts/margin-note/margin-note';
import type { TokenPlace, TokenPlaceNames } from './access-tokens';

// The margin notes of the Access Tokens and Settings pages: "Looking for X? It's on Y."

type Note = { title: string; body: ReactNode };

// A note that points up a level links there; one that points down only says where.
const to = (label: string): ReactElement => (
  <Link kind="inline" href="#">
    {label}
  </Link>
);

const ownTokens: Note = {
  title: 'Looking for your own tokens?',
  body: <>Personal tokens are made in {to('Profile settings')}.</>,
};

/** The margin notes of each Access Tokens page: where the other kinds of token are made. */
export const tokenNotesFor = (place: TokenPlace, names: TokenPlaceNames): Note[] =>
  place === 'organization'
    ? [
        {
          title: 'Looking for project tokens?',
          body: 'Each project makes its own on its Access Tokens page. They are listed here under Created elsewhere.',
        },
        {
          title: 'Looking for target tokens?',
          body: 'CDN and legacy registry tokens are made on each target’s Access Tokens page.',
        },
        ownTokens,
      ]
    : place === 'project'
      ? [
          {
            title: 'Looking for organization tokens?',
            body: (
              <>
                Tokens that reach every project are made on{' '}
                {to(`${names.organization} › Access Tokens`)}. The ones that can reach{' '}
                {names.project} are listed here under Created elsewhere.
              </>
            ),
          },
          {
            title: 'Looking for target tokens?',
            body: 'CDN and legacy registry tokens are made on each target’s Access Tokens page.',
          },
          ownTokens,
        ]
      : [
          {
            title: 'Looking for project tokens?',
            body: (
              <>
                Tokens for the whole project are made on {to(`${names.project} › Access Tokens`)}.
                The ones that can reach {names.target} are listed here under Created elsewhere.
              </>
            ),
          },
          {
            title: 'Looking for organization tokens?',
            body: (
              <>
                Tokens that reach every project are made on{' '}
                {to(`${names.organization} › Access Tokens`)}.
              </>
            ),
          },
          ownTokens,
        ];

const profileNote: Note = {
  title: 'Looking for your profile?',
  body: <>Your name, Bell and Activity choices are in {to('Profile settings')}.</>,
};

/** The margin notes of each Settings page: where the other levels' settings are. */
export const settingsNotesFor = (place: TokenPlace, names: TokenPlaceNames): Note[] => {
  const projectSettings: Note = {
    title: 'Looking for project settings?',
    body: 'Slug, GitHub check names and Delete project are on each project’s Settings page.',
  };
  const targetSettings: Note = {
    title: 'Looking for target settings?',
    body: 'Slug and Delete target are on each target’s Settings page.',
  };
  const organizationSettings: Note = {
    title: 'Looking for organization settings?',
    body: (
      <>Slug, ownership and Delete organization are on {to(`${names.organization} › Settings`)}.</>
    ),
  };
  return place === 'organization'
    ? [projectSettings, targetSettings, profileNote]
    : place === 'project'
      ? [organizationSettings, targetSettings]
      : [
          {
            title: 'Looking for project settings?',
            body: (
              <>
                Slug, GitHub check names and Delete project are on{' '}
                {to(`${names.project} › Settings`)}.
              </>
            ),
          },
          organizationSettings,
          {
            title: 'Looking for legacy registry tokens?',
            body: (
              <>
                They are on {to(`${names.target} › Access Tokens`)}, with the target’s CDN tokens.
              </>
            ),
          },
        ];
};

/** A page's notes, for `PageArticle`'s `notes`. */
export function PlaceNotes({ notes }: { notes: readonly Note[] }): ReactElement {
  return (
    <>
      {notes.map(note => (
        <MarginNote key={note.title} title={note.title}>
          {note.body}
        </MarginNote>
      ))}
    </>
  );
}
