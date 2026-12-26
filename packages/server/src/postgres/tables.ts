/**
 * The table of access. Put it into your migrations. To run it again does
 * nothing.
 *
 * @example
 * ```ts
 * await sql.unsafe(tables);
 * ```
 */
export const tables = `create table if not exists access (
  owner text collate "C" primary key,
  sources json not null default '{}',
  told json,
  changed_at timestamptz not null default now()
)`;
