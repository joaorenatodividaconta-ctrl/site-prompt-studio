
create type public.app_role as enum ('admin','moderator','user');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  created_at timestamptz not null default now()
);
grant select on public.profiles to anon, authenticated;
grant update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "profiles public read" on public.profiles for select to anon, authenticated using (true);
create policy "profiles own update" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "own roles read" on public.user_roles for select to authenticated using (auth.uid() = user_id);

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, username)
  values (new.id, coalesce(nullif(new.raw_user_meta_data->>'username',''), split_part(new.email,'@',1)));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create table public.articles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  category text not null,
  summary text not null default '',
  image_url text,
  infobox jsonb not null default '{}'::jsonb,
  content text not null default '',
  featured boolean not null default false,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select on public.articles to anon, authenticated;
grant all on public.articles to service_role;
alter table public.articles enable row level security;
create policy "articles public read" on public.articles for select to anon, authenticated using (true);

create table public.article_revisions (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references public.articles(id) on delete cascade,
  title text not null,
  summary text not null default '',
  image_url text,
  infobox jsonb not null default '{}'::jsonb,
  content text not null default '',
  note text not null default '',
  author_id uuid,
  status text not null default 'pending',
  reviewed_by uuid,
  created_at timestamptz not null default now()
);
grant select on public.article_revisions to anon, authenticated;
grant insert on public.article_revisions to authenticated;
grant all on public.article_revisions to service_role;
alter table public.article_revisions enable row level security;
create policy "revisions public read" on public.article_revisions for select to anon, authenticated using (true);
create policy "revisions submit" on public.article_revisions for insert to authenticated
  with check (author_id = auth.uid() and status = 'pending' and reviewed_by is null);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references public.articles(id) on delete cascade,
  author_id uuid not null,
  body text not null,
  created_at timestamptz not null default now()
);
grant select on public.comments to anon, authenticated;
grant insert, delete on public.comments to authenticated;
grant all on public.comments to service_role;
alter table public.comments enable row level security;
create policy "comments public read" on public.comments for select to anon, authenticated using (true);
create policy "comments own insert" on public.comments for insert to authenticated with check (author_id = auth.uid() and length(body) between 1 and 2000);
create policy "comments delete own or mod" on public.comments for delete to authenticated
  using (author_id = auth.uid() or public.has_role(auth.uid(),'moderator') or public.has_role(auth.uid(),'admin'));

create or replace function public.is_mod(_uid uuid) returns boolean language sql stable security definer set search_path = public as $$
  select public.has_role(_uid,'moderator') or public.has_role(_uid,'admin')
$$;
revoke execute on function public.is_mod(uuid) from public, anon;
grant execute on function public.is_mod(uuid) to authenticated, service_role;

create or replace function public.create_article(_slug text, _title text, _category text, _summary text, _image_url text, _infobox jsonb, _content text)
returns text language plpgsql security definer set search_path = public as $$
declare _id uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  insert into articles (slug,title,category,summary,image_url,infobox,content,created_by)
  values (_slug,_title,_category,_summary,nullif(_image_url,''),_infobox,_content,auth.uid()) returning id into _id;
  insert into article_revisions (article_id,title,summary,image_url,infobox,content,note,author_id,status,reviewed_by)
  values (_id,_title,_summary,nullif(_image_url,''),_infobox,_content,'Criação do artigo',auth.uid(),'approved',auth.uid());
  return _slug;
end $$;
revoke execute on function public.create_article(text,text,text,text,text,jsonb,text) from public, anon;
grant execute on function public.create_article(text,text,text,text,text,jsonb,text) to authenticated;

create or replace function public.review_revision(_rev uuid, _approve boolean)
returns void language plpgsql security definer set search_path = public as $$
declare r article_revisions;
begin
  if not public.is_mod(auth.uid()) then raise exception 'not allowed'; end if;
  select * into r from article_revisions where id = _rev and status = 'pending';
  if not found then raise exception 'revision not pending'; end if;
  update article_revisions set status = case when _approve then 'approved' else 'rejected' end, reviewed_by = auth.uid() where id = _rev;
  if _approve then
    update articles set title=r.title, summary=r.summary, image_url=r.image_url, infobox=r.infobox, content=r.content, updated_at=now() where id = r.article_id;
  end if;
end $$;
revoke execute on function public.review_revision(uuid,boolean) from public, anon;
grant execute on function public.review_revision(uuid,boolean) to authenticated;

create or replace function public.revert_to_revision(_rev uuid)
returns void language plpgsql security definer set search_path = public as $$
declare r article_revisions;
begin
  if not public.is_mod(auth.uid()) then raise exception 'not allowed'; end if;
  select * into r from article_revisions where id = _rev and status = 'approved';
  if not found then raise exception 'revision not approved'; end if;
  insert into article_revisions (article_id,title,summary,image_url,infobox,content,note,author_id,status,reviewed_by)
  values (r.article_id,r.title,r.summary,r.image_url,r.infobox,r.content,'Revertido para versão anterior',auth.uid(),'approved',auth.uid());
  update articles set title=r.title, summary=r.summary, image_url=r.image_url, infobox=r.infobox, content=r.content, updated_at=now() where id = r.article_id;
end $$;
revoke execute on function public.revert_to_revision(uuid) from public, anon;
grant execute on function public.revert_to_revision(uuid) to authenticated;

insert into public.articles (slug,title,category,summary,infobox,content,featured) values
('dragon','Fruta Dragon','Frutas','Uma das frutas míticas mais poderosas do jogo, capaz de transformar o usuário em um dragão colossal.',
 '{"Nome":"Dragon","Origem":"Fruta Mítica","Afiliação":"Qualquer usuário","Primeira aparição":"Primeiro Mar (Revendedor)","Status":"Disponível"}', 
'## Visão geral
A Fruta Dragon é uma fruta do tipo Besta e raridade Mítica. Ela permite que o usuário se transforme em um dragão, ganhando voo e ataques de fogo devastadores.

## Habilidades
- **Respiração Flamejante**: lança um jato de fogo contínuo.
- **Garras Ardentes**: ataque corpo a corpo em área.
- **Transformação**: vira um dragão que pode voar pelo mapa.

## Dicas
Combina muito bem com a espada [[cursed-dual-katana|Cursed Dual Katana]] para alcançar o [[castelo-no-mar|Castelo no Mar]] rapidamente.', true),
('dough','Fruta Dough','Frutas','Fruta mítica do tipo Elemental, famosa pelos combos e pelo despertar contra o chefe Cake Prince.',
 '{"Nome":"Dough","Origem":"Fruta Mítica Elemental","Afiliação":"Qualquer usuário","Primeira aparição":"Terceiro Mar","Status":"Disponível"}',
'## Visão geral
A Fruta Dough transforma o corpo do usuário em massa, permitindo esticar, prender e golpear os inimigos.

## Despertar
Para despertar a Dough é preciso derrotar o Dough King na Ilha do Bolo, no Terceiro Mar.

## Uso em PvP
É uma das frutas favoritas para combate entre jogadores graças aos seus atordoamentos.', false),
('rip-indra','Rip_Indra','Personagens','Chefe raid lendário do Terceiro Mar, conhecido por seus ataques de raio e sua dificuldade extrema.',
 '{"Nome":"rip_indra","Origem":"Terceiro Mar","Afiliação":"Chefes","Primeira aparição":"Atualização 15","Status":"Ativo"}',
'## Visão geral
Rip_Indra é um dos chefes mais difíceis do jogo. Ele aparece no [[castelo-no-mar|Castelo no Mar]] quando os jogadores usam os Haki lendários.

## Ataques
- Raios em área
- Golpes rápidos de espada
- Teleporte

## Recompensas
Derrotá-lo pode recompensar com a espada Dark Dagger e a cor de Haki Valkyrie.', false),
('castelo-no-mar','Castelo no Mar','Locais','Fortaleza gigante no Terceiro Mar, ponto de partida de raids e eventos de piratas.',
 '{"Nome":"Castle on the Sea","Origem":"Terceiro Mar","Afiliação":"Neutro","Primeira aparição":"Atualização 15","Status":"Acessível"}',
'## Visão geral
O Castelo no Mar é uma das maiores ilhas do Terceiro Mar. Ali ficam vendedores importantes e o portal para chamar [[rip-indra|Rip_Indra]].

## Eventos
Periodicamente o castelo é invadido por piratas e os jogadores precisam defendê-lo.

## Pontos de interesse
- Mestre de estilos de luta
- Portal dos Haki lendários', false),
('marinha','Marinha','Facções','Uma das duas facções que o jogador pode escolher ao começar, focada em caçar piratas.',
 '{"Nome":"Marines","Origem":"Primeiro Mar","Afiliação":"Governo","Primeira aparição":"Lançamento do jogo","Status":"Ativa"}',
'## Visão geral
Ao entrar no jogo pela primeira vez, o jogador escolhe entre Piratas e Marinha. Os marinheiros começam no Vilarejo da Marinha.

## Vantagens
- Recompensa de honra ao derrotar piratas
- Base inicial bem protegida

## Rivalidade
A Marinha caça jogadores piratas com recompensa alta. Usuários da [[dragon|Fruta Dragon]] costumam ser alvos famosos.', false),
('cursed-dual-katana','Cursed Dual Katana','Itens','Espada lendária de duas lâminas, obtida ao combinar as katanas Tushita e Yama.',
 '{"Nome":"Cursed Dual Katana (CDK)","Origem":"Terceiro Mar","Afiliação":"Espadachins","Primeira aparição":"Atualização 17","Status":"Obtível"}',
'## Visão geral
A Cursed Dual Katana é uma das espadas mais desejadas. Para obtê-la é preciso dominar a Tushita e a Yama e completar provas difíceis.

## Como obter
1. Domine Tushita e Yama até o nível 350.
2. Complete as provas no Túmulo Assombrado.
3. Vença o chefe Cursed Skeleton.

## Combos
Funciona muito bem junto com a [[dough|Fruta Dough]].', false);

insert into public.article_revisions (article_id,title,summary,infobox,content,note,status)
select id,title,summary,infobox,content,'Versão inicial','approved' from public.articles;
