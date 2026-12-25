-- Dedicated ADSN project only. Only aggregate dimensions are stored.
create schema if not exists adsn;
revoke all on schema adsn from public, anon, authenticated;
create table adsn.counts (
 day date not null, section text not null, source text not null, action text not null,
 total bigint not null default 1, primary key(day,section,source,action)
);
alter table adsn.counts enable row level security;
revoke all on adsn.counts from public, anon, authenticated;
create or replace function public.adsn_count(section_name text,source_name text,metric text)
returns void language plpgsql security definer set search_path='' as $$
begin
 if (current_setting('request.headers',true)::json->>'origin') is distinct from 'https://theadsn.com'
 or section_name is null or section_name not in ('home','answers','benchmarks','earnings','creators','interviews','daily','sponsor','irl','adsys','unwrapped','ventures','other')
 or source_name is null or source_name !~ '^(direct|internal|other|search|social|(ref|utm)_(chatgpt|perplexity|claude|gemini|copilot|grok|deepseek|mistral))$'
 or metric is null or metric not in ('view','clip_start','sponsor_click') then return; end if;
 insert into adsn.counts as c(day,section,source,action)
 values ((now() at time zone 'America/Chicago')::date,section_name,source_name,metric)
 on conflict(day,section,source,action) do update set total=c.total+1;
end $$;
revoke all on function public.adsn_count(text,text,text) from public,authenticated;
grant execute on function public.adsn_count(text,text,text) to anon;