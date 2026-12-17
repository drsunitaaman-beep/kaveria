-- ============================================================================
-- KAVERIA · 0011_storage
-- Private bucket for product images. Files live under
--   product-images/<business_id>/<file>
-- and can only be read or written by members of that business.
-- ============================================================================

-- Safe cast: returns null instead of raising when a path segment is not a UUID.
create or replace function public.try_uuid(p_text text)
returns uuid
language plpgsql
immutable
as $$
begin
  return p_text::uuid;
exception
  when invalid_text_representation then
    return null;
end;
$$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  false,
  5 * 1024 * 1024, -- 5 MB
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do nothing;

create policy "product_images_select_member"
on storage.objects for select to authenticated
using (
  bucket_id = 'product-images'
  and public.is_business_member(public.try_uuid((storage.foldername(name))[1]))
);

create policy "product_images_insert_admin"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'product-images'
  and public.has_business_role(
    public.try_uuid((storage.foldername(name))[1]),
    array['owner', 'manager']::public.member_role[]
  )
);

create policy "product_images_update_admin"
on storage.objects for update to authenticated
using (
  bucket_id = 'product-images'
  and public.has_business_role(
    public.try_uuid((storage.foldername(name))[1]),
    array['owner', 'manager']::public.member_role[]
  )
);

create policy "product_images_delete_admin"
on storage.objects for delete to authenticated
using (
  bucket_id = 'product-images'
  and public.has_business_role(
    public.try_uuid((storage.foldername(name))[1]),
    array['owner', 'manager']::public.member_role[]
  )
);
