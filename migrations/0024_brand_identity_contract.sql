-- A read-only native contract for the connected brand's public display name.
-- Source table settings remain owned by their settings module; the BFF permits
-- branding only the fixed id/platform_name read projection, never a settings write.
insert into adminpoint.business_resource_contracts(resource,module_code) values('brand_identity','branding');
