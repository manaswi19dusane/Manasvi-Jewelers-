import { PGlite } from '@electric-sql/pglite'
import { readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs'

// Model only the platform-owned relations referenced by the application migration.
const db = new PGlite()
try {
  await db.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    create schema storage;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
    create table storage.objects(id uuid default gen_random_uuid(),name text,bucket_id text references storage.buckets(id));
    alter table storage.objects enable row level security;
    grant usage on schema auth,storage to anon,authenticated;
    grant all on storage.objects to anon,authenticated;
  `)
  for (const file of readdirSync('supabase/migrations').filter(x => x.endsWith('.sql')).sort()) {
    await db.exec(readFileSync('supabase/migrations/' + file, 'utf8'))
  }
  await db.exec(readFileSync('supabase/seed.sql','utf8'))
  await db.exec(readFileSync('supabase/tests/access.sql','utf8'))
  console.log('PASS PostgreSQL migration, guest reads, publication, membership, private access, writes and admin boundaries')
  if (process.argv.includes('--types')) {
    const columns = (await db.query(`select table_name,column_name,data_type,is_nullable,column_default from information_schema.columns
      where table_schema='public' order by table_name,ordinal_position`)).rows
    const foreignKeys = (await db.query(`
      select c.conname as name, c.conrelid::regclass::text as tbl, c.confrelid::regclass::text as target,
      a.attname as column from pg_constraint c join pg_attribute a on a.attrelid=c.conrelid and a.attnum=c.conkey[1]
      where contype='f' and c.connamespace='public'::regnamespace order by c.conname`)).rows
    let body = '// Generated from the migrated PostgreSQL schema by scripts/postgres-check.mjs --types\nexport type Database = { public: {\n  Tables: {\n'
    for (const table of new Set(columns.map(c=>c.table_name))) {
      body += '    '+table+': {\n'
      for (const mode of ['Row','Insert','Update']) {
        body += '      '+mode+': {\n'
        for (const c of columns.filter(col=>col.table_name===table)) {
          const nullable = c.is_nullable==='YES'
          const optional = mode==='Update' || (mode==='Insert' && (nullable || c.column_default))
          const type = { boolean:'boolean',integer:'number',ARRAY:'string[]' }[c.data_type] || 'string'
          body += '        '+c.column_name+(optional?'?':'')+': '+type+(nullable?' | null':'')+'\n'
        }
        body += '      }\n'
      }
      const keys=foreignKeys.filter(k=>k.tbl===table && !k.target.includes('.')).map(k=>({
        foreignKeyName:k.name,columns:[k.column],isOneToOne:false,referencedRelation:k.target,referencedColumns:['id']
      }))
      body+='      Relationships: '+JSON.stringify(keys)+'\n    }\n'
    }
    body+='  }\n  Views: Record<never, never>\n  Functions: Record<never, never>\n  Enums: Record<never, never>\n  CompositeTypes: Record<never, never>\n} }\n'
    mkdirSync('src/types',{recursive:true})
    writeFileSync('src/types/database.types.ts',body)
  }
} catch(e) {
  console.error(e.message, e.where, e.detail)
  process.exitCode=1
} finally {await db.close()}
