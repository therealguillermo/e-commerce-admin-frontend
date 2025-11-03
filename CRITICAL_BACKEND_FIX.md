# 🔴 CRITICAL BACKEND FIXES REQUIRED

## Issue 1: Product Image Association (CRITICAL - Blocks All Product Images)

### Problem
When uploading an image for a product, the image uploads successfully but the product's `mainImageId` is never saved. This happens because:

1. **CreateProductSchema** doesn't accept `mainImageId` - so we can't set it during creation
2. **UpdateProductSchema** doesn't accept `mainImageId` - so we can't update it after creation

### Backend Files to Fix

**File**: `/Users/mikebugden/ProgrammingProjects/e-commerce/shop-edge/src/lib/validation/schemas.ts`

#### Current Code (WRONG):
```typescript
export const CreateProductSchema = z.object({
  tenantId: z.string().uuid('Invalid tenant ID format').optional(),
  siteId: z.string().uuid('Invalid site ID format'),
  categoryId: z.string().uuid('Invalid category ID format').optional(),
  slug: z.string().min(1, 'Slug is required').max(255, 'Slug too long'),
  title: z.string().min(1, 'Title is required').max(255, 'Title too long'),
  description: z.string().optional(),
  status: z.enum(['draft', 'active', 'archived']).default('draft'),
  // ❌ mainImageId is MISSING!
});

export const UpdateProductSchema = z.object({
  categoryId: z.string().uuid('Invalid category ID format').optional(),
  slug: z.string().min(1, 'Slug is required').max(255, 'Slug too long').optional(),
  title: z.string().min(1, 'Title is required').max(255, 'Title too long').optional(),
  description: z.string().optional(),
  status: z.enum(['draft', 'active', 'archived']).optional(),
  // ❌ mainImageId is MISSING!
});
```

#### Fixed Code (CORRECT):
```typescript
export const CreateProductSchema = z.object({
  tenantId: z.string().uuid('Invalid tenant ID format').optional(),
  siteId: z.string().uuid('Invalid site ID format'),
  categoryId: z.string().uuid('Invalid category ID format').optional(),
  slug: z.string().min(1, 'Slug is required').max(255, 'Slug too long'),
  title: z.string().min(1, 'Title is required').max(255, 'Title too long'),
  description: z.string().optional(),
  status: z.enum(['draft', 'active', 'archived']).default('draft'),
  mainImageId: z.string().uuid('Invalid image ID format').nullable().optional(), // ✅ ADD THIS
});

export const UpdateProductSchema = z.object({
  categoryId: z.string().uuid('Invalid category ID format').optional(),
  slug: z.string().min(1, 'Slug is required').max(255, 'Slug too long').optional(),
  title: z.string().min(1, 'Title is required').max(255, 'Title too long').optional(),
  description: z.string().optional(),
  status: z.enum(['draft', 'active', 'archived']).optional(),
  mainImageId: z.string().uuid('Invalid image ID format').nullable().optional(), // ✅ ADD THIS
});
```

### Also Update Product Creation Route

**File**: `/Users/mikebugden/ProgrammingProjects/e-commerce/shop-edge/src/products/routes/products.ts`

**Line ~399-410** - Update the product creation to include `mainImageId`:

```typescript
const newProduct = {
  id: crypto.randomUUID(),
  tenantId: userTenantId,
  siteId: body.siteId,
  categoryId: categoryId,
  slug: body.slug,
  title: body.title,
  description: body.description,
  status: body.status ?? 'draft',
  mainImageId: body.mainImageId ?? null, // ✅ ADD THIS LINE
  createdAt: now,
  updatedAt: now,
};
```

### Testing After Fix

1. **Create Product with Image**:
   - Upload image in ProductForm
   - Create product
   - Check database: `SELECT * FROM products WHERE id = '...'` - verify `mainImageId` is set
   - Edit product - verify image still shows

2. **Update Product Image**:
   - Edit existing product
   - Upload/replace image
   - Save
   - Check database - verify `mainImageId` is updated

3. **Remove Product Image**:
   - Edit product
   - Remove image
   - Save
   - Check database - verify `mainImageId` is NULL

---

## Issue 2: Image Display Authentication (Optional Fix)

The raw image endpoint requires authentication, but this is handled by the frontend now. However, if you want to make images publicly accessible (better for performance), you can:

**File**: `/Users/mikebugden/ProgrammingProjects/e-commerce/shop-edge/src/images/routes/images.ts`

Consider making the raw image endpoint public OR adding tenant validation (recommended for security):

```typescript
// Option 1: Make raw image public (but add tenant validation)
app.openapi(getRawImageRoute, async (c) => {
  // ... existing code ...
  // Add tenant validation to ensure user can only access their tenant's images
  const userTenantId = c.get('userTenantId'); // Get from context if available
  if (meta.tenantId !== userTenantId) {
    return c.json({ error: 'Access denied' }, 403);
  }
  // ... rest of code ...
});

// Option 2: Keep auth required (current) - frontend handles it
// No changes needed
```

---

## Summary

**MUST FIX** (Blocks all product images):
- ✅ Add `mainImageId` to `CreateProductSchema`
- ✅ Add `mainImageId` to `UpdateProductSchema`
- ✅ Update product creation route to include `mainImageId`

**OPTIONAL** (Performance improvement):
- Consider making raw image endpoint public with tenant validation

**After fixes, test:**
1. Create product with image → Verify `mainImageId` saved
2. Update product image → Verify `mainImageId` updated
3. View product list → Verify images display
4. Edit product → Verify image still shows

