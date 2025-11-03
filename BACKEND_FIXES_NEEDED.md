# Critical Backend Fixes Needed for Image Functionality

## Issue 1: Product Update Schema Missing `mainImageId` (CRITICAL)

**Location**: `/Users/mikebugden/ProgrammingProjects/e-commerce/shop-edge/src/lib/validation/schemas.ts`

**Problem**: The `UpdateProductSchema` does not include `mainImageId`, which means when the frontend tries to update a product with an image, the field is stripped out during Zod validation.

**Current Code**:
```typescript
export const UpdateProductSchema = z.object({
  categoryId: z.string().uuid('Invalid category ID format').optional(),
  slug: z.string().min(1, 'Slug is required').max(255, 'Slug too long').optional(),
  title: z.string().min(1, 'Title is required').max(255, 'Title too long').optional(),
  description: z.string().optional(),
  status: z.enum(['draft', 'active', 'archived']).optional(),
});
```

**Fix Required**:
```typescript
export const UpdateProductSchema = z.object({
  categoryId: z.string().uuid('Invalid category ID format').optional(),
  slug: z.string().min(1, 'Slug is required').max(255, 'Slug too long').optional(),
  title: z.string().min(1, 'Title is required').max(255, 'Title too long').optional(),
  description: z.string().optional(),
  status: z.enum(['draft', 'active', 'archived']).optional(),
  mainImageId: z.string().uuid('Invalid image ID format').nullable().optional(), // ADD THIS LINE
});
```

**Impact**: Without this fix, product images cannot be set or updated. The image uploads successfully but the product never gets associated with it.

---

## Issue 2: Site Settings API Endpoints Missing

**Location**: `/Users/mikebugden/ProgrammingProjects/e-commerce/shop-edge/src/sites/` (or new file)

**Problem**: The database schema has `site_settings` table with `logoImageId`, but there are no API endpoints to:
- Get site settings: `GET /api/sites/{id}/settings`
- Update site settings: `PUT /api/sites/{id}/settings`

**Required Endpoints**:

### GET /api/sites/{id}/settings
- Returns site settings including `logoImageId`
- Should return default settings if none exist

### PUT /api/sites/{id}/settings
- Updates site settings
- Accepts: `siteTitle`, `logoImageId`, `theme`, `config` (JSON)
- Should create settings if they don't exist

**Schema Reference** (from `schema.ts`):
```typescript
siteSettings: {
  id: uuid,
  tenantId: uuid,
  siteId: uuid (unique per site),
  siteTitle: string,
  logoUrl: string (deprecated),
  logoImageId: uuid (references images.id),
  theme: string,
  config: JSON object
}
```

**Impact**: Site logo cannot be set or displayed without these endpoints.

---

## Verification Steps After Fixes

1. **Product Image Fix**:
   - Upload an image for a product
   - Verify the product's `mainImageId` is set in the database
   - Verify the image displays in the product list
   - Verify the image can be updated/replaced

2. **Site Settings Fix**:
   - Create/update site settings with a logo
   - Verify `logoImageId` is stored correctly
   - Verify logo displays on site management page

---

## Frontend Status

The frontend is already implemented and ready once these backend fixes are in place:
- ✅ Product image upload component
- ✅ Product image display component
- ✅ Site settings UI (ready, just needs API endpoints)
- ✅ Image library/gallery view
- ✅ All image-related API client functions

