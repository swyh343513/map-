alter table public.photos
  add column if not exists image_path text,
  add column if not exists user_id uuid references auth.users(id) on delete set null;

create policy "Authenticated users can upload photos"
  on public.photos for insert to authenticated
  with check (
    auth.uid() = user_id
    and image_path is not null
    and (storage.foldername(image_path))[1] = auth.uid()::text
  );

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('campus-photos', 'campus-photos', true, 8388608, array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do update set public = true, file_size_limit = 8388608,
  allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif'];

create policy "Public can view campus photos"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'campus-photos');

create policy "Users can upload photos to their folder"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'campus-photos' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Users can remove their own uploaded photo files"
  on storage.objects for delete to authenticated
  using (bucket_id = 'campus-photos' and (storage.foldername(name))[1] = auth.uid()::text);
