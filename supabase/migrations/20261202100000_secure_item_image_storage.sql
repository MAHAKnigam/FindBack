begin;

-- Keep item photos private while limiting uploads to common web image formats.
update storage.buckets
set file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']::text[]
where id = 'item-images';

-- Allow temporary signed URLs only for images attached to active public reports.
drop policy if exists "Anyone can view images attached to active reports" on storage.objects;
create policy "Anyone can view images attached to active reports"
on storage.objects
for select
to anon, authenticated
using (
  bucket_id = 'item-images'
  and exists (
    select 1
    from public.report_images as ri
    join public.item_reports as ir on ir.id = ri.report_id
    where ri.image_path = storage.objects.name
      and ir.status = 'active'
  )
);

commit;
