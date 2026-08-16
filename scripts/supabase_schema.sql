-- Enable pgvector extension
create extension if not exists vector;

-- Recreate table with 3072 dimensions (Gemini embedding-001)
drop table if exists zoning_documents cascade;

create table zoning_documents (
  id uuid primary key default gen_random_uuid(),
  content text not null,
  metadata jsonb default '{}'::jsonb,
  embedding vector(3072)
);

-- Similarity search function callable via RPC / LangChain
create or replace function match_zoning_documents (
  query_embedding vector(3072),
  match_threshold float default 0.3,
  match_count int default 10
)
returns table (
  id uuid,
  content text,
  metadata jsonb,
  similarity float
)
language sql stable
as $$
  select
    zoning_documents.id,
    zoning_documents.content,
    zoning_documents.metadata,
    1 - (zoning_documents.embedding <=> query_embedding) as similarity
  from zoning_documents
  where 1 - (zoning_documents.embedding <=> query_embedding) > match_threshold
  order by similarity desc
  limit match_count;
$$;
