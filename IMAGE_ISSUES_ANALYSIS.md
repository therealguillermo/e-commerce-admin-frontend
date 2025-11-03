# Image Functionality Issues - Complete Analysis

## Issue Summary

After thorough investigation, I've identified **3 critical issues** preventing images from working properly:

---

## 🔴 CRITICAL ISSUE #1: Backend Schema Missing `mainImageId`

**Problem**: The `UpdateProductSchema` in the backend doesn't include `mainImageId`, so when the frontend tries to update a product with an image, Zod validation strips the field before it reaches the database.

**Location**: `/Users/mikebugden/ProgrammingProjects/e-commerce/shop-edge/src/lib/validation/schemas.ts:28`

**Current Schema**:
```typescript
export const UpdateProductSchema = z.object({
  categoryId: z.string().uuid('Invalid category ID format').optional(),
  slug: z.string().min(1, 'Slug is required').max(255, 'Slug too long').optional(),
  title: z.string().min(1, 'Title is required').max(255, 'Title too long').optional(),
  description: z.string().optional(),
  status: z.enum(['draft', 'active', 'archived']).optional(),
  // ❌ mainImageId is MISSING!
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
  mainImageId: z.string().uuid('Invalid image ID format').nullable().optional(), // ✅ ADD THIS
});
```

**Impact**: 
- ✅ Image uploads successfully to R2
- ✅ Image appears in site images list
- ❌ Product `mainImageId` is never set
- ❌ Product shows "No Image" even after upload
- ❌ Image thumbnails don't display for products

**Workaround**: None - this MUST be fixed in the backend.

---

## 🔴 CRITICAL ISSUE #2: Image Display Requires Authentication

**Problem**: The `/api/images/raw/{id}` endpoint requires authentication (Bearer token), but HTML `<img>` tags cannot send Authorization headers. This means images won't display even if `mainImageId` is set correctly.

**Location**: `/Users/mikebugden/ProgrammingProjects/e-commerce/shop-edge/src/images/routes/images.ts:17-18`

**Current Implementation**:
```typescript
app.use('*', authMiddleware); // Applied to ALL routes including raw image
```

**Impact**:
- ❌ Images fail to load in browser (401 Unauthorized)
- ❌ Image thumbnails show broken image icons
- ❌ Product images won't display

**Possible Solutions**:

### Option A: Make Raw Image Endpoint Public (Recommended for MVP)
Remove auth middleware from the raw image route:
```typescript
// Apply auth to all routes EXCEPT raw image
app.use('*', authMiddleware);
app.openapi(getRawImageRoute, async (c) => {
  // No auth check - public access
  // BUT: Consider adding tenant/site validation to ensure images are only accessible
  // for the correct tenant/site
});
```

**Security Note**: This makes images publicly accessible if someone knows the image ID. Consider:
- Adding tenant/site validation in the route handler
- Using signed URLs (more complex)
- Or implementing a proxy endpoint in the frontend

### Option B: Frontend Proxy Approach
Create a proxy endpoint that fetches images with auth and serves them as blob URLs:
```typescript
// In frontend, fetch image with auth and create blob URL
const response = await fetch(imageUrl, {
  headers: { Authorization: `Bearer ${token}` }
});
const blob = await response.blob();
const blobUrl = URL.createObjectURL(blob);
// Use blobUrl in <img src={blobUrl} />
```

**Trade-off**: More complex, requires managing blob URLs and cleanup.

---

## 🟡 ISSUE #3: Site Settings API Endpoints Missing

**Problem**: The database schema has `site_settings` with `logoImageId`, but there are no API endpoints to get or update site settings.

**Required Endpoints**:
- `GET /api/sites/{id}/settings` - Get site settings (create default if none exist)
- `PUT /api/sites/{id}/settings` - Update site settings

**Schema** (from `schema.ts`):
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

**Impact**: 
- ❌ Site logo cannot be set
- ❌ Site logo cannot be displayed
- ❌ Site title/theme/config cannot be managed through UI

**Frontend Status**: ✅ Ready - UI components are implemented, just need backend endpoints.

---

## Current Frontend Flow Analysis

### Product Image Upload Flow (Current - Broken)

1. **User uploads image** in ProductForm
   - ✅ `ImageUpload` component calls `imagesApi.upload()`
   - ✅ Image uploads successfully to `/api/images`
   - ✅ Returns `{ image: { id: "..." } }`
   - ✅ Calls `onImageUploaded(imageId)`

2. **Image ID stored in state**
   - ✅ `setMainImageId(imageId)` updates local state
   - ✅ If editing: Calls `updateMutation.mutate({ mainImageId: imageId })`
   - ❌ **Backend rejects `mainImageId`** (schema validation fails)

3. **If creating new product**
   - ✅ Product created successfully
   - ✅ `onSuccess` callback tries to update product with image
   - ❌ **Backend rejects `mainImageId`** (schema validation fails)

4. **Image display**
   - ✅ Frontend queries products
   - ❌ Product has `mainImageId: null` (was never saved)
   - ❌ `ImageDisplay` component tries to load image
   - ❌ **Image fails to load** (401 Unauthorized even if ID was set)

### What's Working ✅
- Image upload to R2
- Image listing in gallery
- Image metadata storage
- Frontend UI components
- Frontend API client functions

### What's Broken ❌
- Product image association (schema issue)
- Image display (auth issue)
- Site logo management (missing endpoints)

---

## Recommended Fix Order

1. **Fix Issue #1** (Backend Schema) - **HIGHEST PRIORITY**
   - Add `mainImageId` to `UpdateProductSchema`
   - Test: Upload image for product, verify `mainImageId` is saved

2. **Fix Issue #2** (Image Display Auth) - **HIGH PRIORITY**
   - Either make raw image endpoint public (with tenant validation)
   - Or implement frontend proxy approach
   - Test: Verify images display in product lists

3. **Fix Issue #3** (Site Settings) - **MEDIUM PRIORITY**
   - Implement site settings endpoints
   - Test: Upload site logo, verify it displays

---

## Testing Checklist (After Fixes)

### Product Images
- [ ] Upload image for existing product → Verify `mainImageId` is set in DB
- [ ] Upload image when creating product → Verify `mainImageId` is set in DB
- [ ] View product in list → Verify image thumbnail displays
- [ ] View product in content view → Verify image thumbnail displays
- [ ] Replace product image → Verify old image replaced
- [ ] Remove product image → Verify `mainImageId` set to null

### Image Display
- [ ] Verify image URLs are correct format
- [ ] Verify images load in browser (check Network tab)
- [ ] Verify images display in product lists
- [ ] Verify images display in image gallery
- [ ] Verify broken images show fallback UI

### Site Logo
- [ ] Upload site logo → Verify `logoImageId` is set in site settings
- [ ] Display site logo on site management page
- [ ] Replace site logo → Verify old logo replaced
- [ ] Remove site logo → Verify `logoImageId` set to null

