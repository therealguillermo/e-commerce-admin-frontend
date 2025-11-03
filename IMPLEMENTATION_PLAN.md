# Admin Panel Implementation Plan

## Executive Summary

This document outlines a comprehensive implementation plan for building a multi-tenant e-commerce admin panel. The plan is organized into phases, prioritizing core functionality while maintaining clean architecture and best practices.

**Key Decisions:**
- **Framework**: React with Vite (fast development, excellent DX)
- **UI Library**: shadcn/ui + Tailwind CSS (modern, customizable, accessible)
- **State Management**: TanStack Query (React Query) for server state + Zustand for client state
- **Form Handling**: React Hook Form with Zod validation
- **HTTP Client**: TanStack Query's built-in fetch (with custom API client wrapper)
- **Routing**: React Router v6

---

## Phase 1: Project Setup & Foundation

### 1.1 Framework Selection & Justification

**Selected: React + Vite**

**Rationale:**
- Fast development with HMR (Hot Module Replacement)
- Excellent TypeScript support
- Lightweight build tooling
- Easy to configure environment variables
- Strong ecosystem and community support
- No opinionated routing (flexibility for custom routing needs)

**Alternative Considered:** Next.js
- **Rejected because:** SSR/SSG not needed for admin panel (client-side only), simpler setup with Vite, faster development iteration

### 1.2 Project Structure

```
shop-admin-frontend/
├── public/
│   └── assets/
├── src/
│   ├── api/                    # API client and endpoint definitions
│   │   ├── client.ts          # Centralized API client with interceptors
│   │   ├── auth.ts            # Authentication endpoints
│   │   ├── tenants.ts         # Tenant endpoints
│   │   ├── sites.ts           # Site endpoints
│   │   ├── categories.ts      # Category endpoints
│   │   ├── products.ts        # Product endpoints
│   │   └── images.ts          # Image endpoints
│   ├── components/            # Reusable UI components
│   │   ├── ui/               # shadcn/ui components
│   │   ├── layout/           # Layout components (Header, Sidebar, etc.)
│   │   ├── forms/            # Form components
│   │   ├── tables/           # Table components
│   │   └── common/           # Common utilities (Loading, Error, etc.)
│   ├── features/             # Feature-based modules
│   │   ├── auth/
│   │   │   ├── components/   # Login, Register, etc.
│   │   │   ├── hooks/        # useAuth, useLogin, etc.
│   │   │   └── types.ts      # Auth-related types
│   │   ├── dashboard/
│   │   ├── sites/
│   │   ├── categories/
│   │   ├── products/
│   │   └── images/
│   ├── lib/                   # Utilities and helpers
│   │   ├── utils.ts          # General utilities
│   │   ├── validations/      # Zod schemas matching backend
│   │   └── constants.ts      # App constants
│   ├── hooks/                 # Global custom hooks
│   ├── stores/                # Zustand stores
│   │   ├── auth.ts           # Auth state (user, tokens)
│   │   └── site-context.ts   # Currently selected site
│   ├── types/                 # TypeScript types
│   │   └── api.ts            # API response types
│   ├── App.tsx               # Main app component
│   ├── main.tsx              # Entry point
│   └── routes.tsx            # Route definitions
├── .env.development
├── .env.production
├── .env.local                 # Gitignored
├── .gitignore
├── package.json
├── tsconfig.json
├── vite.config.ts
└── tailwind.config.js
```

### 1.3 Environment Configuration

**Files to Create:**
- `.env.development`: `VITE_API_BASE_URL=http://localhost:8787`
- `.env.production`: `VITE_API_BASE_URL=https://your-workers-url.workers.dev`
- `.env.local`: Gitignored, for local overrides

**Configuration Pattern:**
```typescript
// src/lib/config.ts
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8787';

export const config = {
  apiBaseUrl: API_BASE_URL,
  isDevelopment: import.meta.env.DEV,
} as const;
```

### 1.4 API Client Architecture

**Design Decisions:**
- Centralized API client with interceptors
- Automatic token refresh on 401 errors
- Request/response interceptors for error handling
- Type-safe endpoints with TypeScript

**Implementation Structure:**
```typescript
// src/api/client.ts
- Base fetch wrapper
- Request interceptor: Add auth token
- Response interceptor: Handle 401, refresh token, retry
- Error formatting
- Type-safe request/response handling
```

**Key Features:**
- Automatic token injection from auth store
- Automatic token refresh on expiration
- Retry logic for failed requests (with exponential backoff)
- Consistent error handling
- Request/response logging in development

### 1.5 Authentication & Token Management Strategy

**Storage Strategy:**
- **Development**: localStorage (easy debugging)
- **Production**: Consider httpOnly cookies (more secure, requires backend support)

**Token Management:**
- Store `accessToken` and `refreshToken` in Zustand store
- Persist to localStorage
- Automatic refresh before expiration (proactive refresh at 14 minutes)
- Clear tokens on logout
- Handle concurrent refresh requests (prevent multiple refresh calls)

**Implementation:**
```typescript
// src/stores/auth.ts (Zustand)
- State: user, accessToken, refreshToken, isAuthenticated
- Actions: login, logout, refreshTokens, setUser
- Persistence: localStorage sync
```

**Token Refresh Strategy:**
- Proactive: Refresh 1 minute before expiration (14-minute mark)
- Reactive: Retry failed request after refresh on 401
- Queue: Queue requests during refresh to prevent race conditions

### 1.6 State Management Approach

**TanStack Query (React Query):**
- **Purpose**: Server state (API data, caching, refetching)
- **Usage**: All API calls, data fetching, mutations
- **Benefits**: Automatic caching, background refetching, optimistic updates

**Zustand:**
- **Purpose**: Client state (auth, UI state, selected site)
- **Usage**: 
  - Auth state (user, tokens)
  - Site context (currently selected site)
  - UI state (modals, sidebars, etc.)
- **Benefits**: Simple, lightweight, no boilerplate

**React Context (if needed):**
- Only for deeply nested prop drilling scenarios
- Prefer Zustand for most global state

### 1.7 UI Library/Framework Selection

**Selected: shadcn/ui + Tailwind CSS**

**Rationale:**
- Modern, accessible components
- Fully customizable (not a dependency, copy-paste components)
- Excellent TypeScript support
- Built on Radix UI primitives
- Tailwind CSS for styling (utility-first, fast development)

**Components to Install:**
- Button, Input, Label, Form, Dialog, Table, Select, Toast, Card, etc.

**Additional Dependencies:**
- `lucide-react` for icons
- `clsx` + `tailwind-merge` for className utilities
- `date-fns` for date formatting

---

## Phase 2: Core Features (Prioritized Implementation)

### Feature 1: Authentication (Login/Register)

**Priority:** P0 (Critical Path)

#### Component Structure
```
features/auth/
├── components/
│   ├── LoginForm.tsx
│   ├── RegisterForm.tsx
│   └── AuthLayout.tsx
├── hooks/
│   ├── useAuth.ts           # Current auth state
│   ├── useLogin.ts          # Login mutation
│   └── useRegister.ts       # Register mutation
└── types.ts
```

#### API Integration Points
- `POST /api/auth/login` - Login endpoint
- `POST /api/tenants/register` - Register endpoint
- `POST /api/auth/refresh` - Token refresh (automatic)
- `GET /api/auth/me` - Verify token on app load

#### State Management Needs
- **Zustand**: Auth store (user, tokens, isAuthenticated)
- **TanStack Query**: Login/register mutations, `me` query

#### Form Validation Requirements
- **Email**: Valid email format, required
- **Password**: 
  - Minimum 8 characters
  - At least one uppercase letter
  - At least one lowercase letter
  - At least one number
  - At least one special character (@$!%*?&)
- **Tenant Name** (register): Required, max 255 chars

**Validation Schema (Zod):**
```typescript
// Match backend schemas exactly from src/lib/validation/schemas.ts
```

#### Error Handling Approach
- **401 Unauthorized**: Invalid credentials - show error message
- **409 Conflict**: Email already registered - show error message
- **429 Rate Limit**: Too many attempts - show cooldown timer
- **Network Errors**: Show generic error with retry option

#### User Experience Flow
1. **Landing Page**: Login/Register toggle
2. **Login Flow**:
   - User enters email/password
   - Submit → Show loading state
   - Success → Store tokens, redirect to dashboard
   - Error → Show inline error message
3. **Register Flow**:
   - User enters tenant name, email, password
   - Real-time password validation feedback
   - Submit → Show loading state
   - Success → Store tokens, redirect to dashboard
   - Error → Show inline error message
4. **Auto-login**: Check token on app load, redirect if invalid

#### Testing Strategy
- Unit tests for form validation
- Integration tests for login/register flows
- E2E tests for complete authentication flow
- Test token refresh mechanism

**Implementation Steps:**
1. Set up API client with auth interceptors
2. Create auth store (Zustand)
3. Create login form component
4. Create register form component
5. Implement login mutation
6. Implement register mutation
7. Add token refresh logic
8. Add protected route wrapper
9. Add auto-login on app load
10. Test complete flow

---

### Feature 2: Dashboard/Overview

**Priority:** P0 (First page after login)

#### Component Structure
```
features/dashboard/
├── components/
│   ├── Dashboard.tsx
│   ├── SiteList.tsx
│   ├── StatsCard.tsx
│   └── QuickActions.tsx
└── hooks/
    └── useDashboard.ts
```

#### API Integration Points
- `GET /api/auth/me` - Get user and tenant info
- `GET /api/sites` - List all sites for tenant

#### State Management Needs
- **TanStack Query**: Sites list query, user query
- **Zustand**: Selected site context (if user selects a site)

#### User Experience Flow
1. **Load Dashboard**:
   - Show loading skeleton
   - Fetch user info and sites
   - Display tenant name and user email
2. **Display Content**:
   - Tenant information card
   - Sites list (table or cards)
   - Quick stats (number of sites, products, etc.)
   - Navigation sidebar/menu
3. **Site Selection**:
   - Click on site → Set as active site
   - Navigate to site-specific pages

#### Testing Strategy
- Test dashboard data loading
- Test site selection
- Test empty state (no sites)

**Implementation Steps:**
1. Create dashboard layout component
2. Create site list component
3. Implement sites query
4. Add navigation sidebar
5. Add site selector/context
6. Add stats cards (placeholder for now)
7. Test dashboard rendering

---

### Feature 3: Site Management

**Priority:** P0 (Core functionality)

#### Component Structure
```
features/sites/
├── components/
│   ├── SiteList.tsx          # List view with table
│   ├── SiteForm.tsx          # Create/Edit form
│   ├── SiteCard.tsx          # Card view option
│   └── DeleteSiteDialog.tsx  # Confirmation dialog
├── hooks/
│   ├── useSites.ts           # List query
│   ├── useSite.ts            # Single site query
│   ├── useCreateSite.ts      # Create mutation
│   ├── useUpdateSite.ts      # Update mutation
│   └── useDeleteSite.ts      # Delete mutation
└── types.ts
```

#### API Integration Points
- `GET /api/sites` - List sites
- `GET /api/sites/{id}` - Get single site
- `POST /api/sites` - Create site
- `PUT /api/sites/{id}` - Update site (owner only)
- `DELETE /api/sites/{id}` - Delete site (owner only)

#### State Management Needs
- **TanStack Query**: Sites list, site detail, mutations
- **Zustand**: Selected site context

#### Form Validation Requirements
- **Slug**: Required, unique per tenant, URL-safe
- **Title**: Optional, max 255 chars
- **URL**: Optional, valid URL format

**Validation:**
- Real-time slug validation (check for uniqueness)
- URL format validation
- Show error if slug already exists

#### Error Handling Approach
- **409 Conflict**: Slug already exists - show inline error
- **403 Forbidden**: Insufficient permissions (owner only) - show error message
- **404 Not Found**: Site not found - redirect to sites list

#### User Experience Flow
1. **List Sites**:
   - Table view with columns: Name, Slug, URL, Created Date, Actions
   - Actions: Edit, Delete, Manage (enter site)
   - Empty state if no sites
2. **Create Site**:
   - Click "Create Site" button
   - Open modal/form page
   - Enter slug (required), title (optional), URL (optional)
   - Real-time slug validation
   - Submit → Show loading → Success → Refresh list
3. **Edit Site**:
   - Click edit button
   - Pre-populate form with existing data
   - Same validation as create
   - Submit → Show loading → Success → Refresh list
4. **Delete Site**:
   - Click delete button
   - Show confirmation dialog
   - Confirm → Show loading → Success → Refresh list
   - Only visible for owner role

#### Testing Strategy
- Test site CRUD operations
- Test slug uniqueness validation
- Test permission checks (owner vs non-owner)
- Test empty states
- Test error handling

**Implementation Steps:**
1. Create sites API endpoints
2. Create site list component
3. Create site form component
4. Implement create mutation
5. Implement update mutation
6. Implement delete mutation with confirmation
7. Add slug validation
8. Add permission checks
9. Test all operations

---

### Feature 4: Site Settings

**Priority:** P1 (Important for site customization)

#### Component Structure
```
features/sites/
├── components/
│   ├── SiteSettings.tsx      # Main settings page
│   ├── SiteImageUpload.tsx   # Image upload component
│   ├── SiteConfigForm.tsx    # Site configuration form
│   └── ImagePreview.tsx      # Image preview component
└── hooks/
    ├── useSiteSettings.ts    # Get/update settings
    └── useImageUpload.ts     # Image upload mutation
```

#### API Integration Points
**Note:** Site settings API endpoints may need to be implemented in backend
- `GET /api/sites/{id}/settings` - Get site settings (may need implementation)
- `PUT /api/sites/{id}/settings` - Update site settings (may need implementation)
- `POST /api/images` - Upload site image
- `GET /api/images/raw/{id}` - Display image

**Backend Schema (from schema.ts):**
```typescript
siteSettings: {
  id, tenantId, siteId (unique),
  siteTitle, logoUrl (deprecated), logoImageId, theme, config (JSON)
}
```

#### State Management Needs
- **TanStack Query**: Site settings query, update mutation, image upload mutation

#### Form Validation Requirements
- **Site Title**: Optional, max 255 chars
- **Logo Image**: Optional, valid image file
- **Theme**: Optional, string
- **Config**: Optional, valid JSON

#### Error Handling Approach
- **Image Upload Errors**: Show error message, allow retry
- **Invalid JSON**: Show validation error
- **File Size Limits**: Validate before upload (check backend limits)

#### User Experience Flow
1. **Load Settings**:
   - Navigate to site settings page
   - Fetch current settings
   - Display current logo if exists
2. **Update Logo**:
   - Drag-and-drop or click to upload
   - Show preview
   - Upload → Show progress → Update settings
   - Remove logo option
3. **Update Configuration**:
   - Edit site title, theme
   - JSON editor for config (with validation)
   - Save → Show loading → Success message

#### Testing Strategy
- Test image upload
- Test settings update
- Test image removal
- Test JSON validation

**Implementation Steps:**
1. **Backend Check**: Verify site settings endpoints exist
2. Create site settings API endpoints (if needed)
3. Create image upload component
4. Create settings form component
5. Implement settings query/mutation
6. Add image preview
7. Add JSON editor/validator
8. Test image upload and settings update

**Questions/Assumptions:**
- **Q1**: Are site settings API endpoints implemented? If not, need to implement first.
- **Q2**: What is the maximum file size for image uploads?
- **Q3**: What image formats are supported?

---

### Feature 5: Category Management

**Priority:** P1 (Required before products)

#### Component Structure
```
features/categories/
├── components/
│   ├── CategoryList.tsx      # List/hierarchy view
│   ├── CategoryForm.tsx      # Create/Edit form
│   ├── CategoryTree.tsx      # Hierarchical tree view
│   ├── CategoryItem.tsx      # Single category item
│   └── DeleteCategoryDialog.tsx
├── hooks/
│   ├── useCategories.ts      # List query
│   ├── useCategoryHierarchy.ts  # Hierarchy query
│   ├── useCategory.ts        # Single category query
│   ├── useCreateCategory.ts  # Create mutation
│   ├── useUpdateCategory.ts  # Update mutation
│   └── useDeleteCategory.ts  # Delete mutation
└── types.ts
```

#### API Integration Points
- `GET /api/categories?siteId={id}` - List categories
- `GET /api/categories/{id}` - Get single category
- `GET /api/categories/hierarchy/{siteId}` - Get hierarchical structure
- `POST /api/categories` - Create category
- `PUT /api/categories/{id}` - Update category
- `DELETE /api/categories/{id}` - Delete category

#### State Management Needs
- **TanStack Query**: Categories list, hierarchy, mutations
- **Zustand**: Selected site context (categories are scoped to site)

#### Form Validation Requirements
- **Slug**: Required, unique per site, URL-safe
- **Name**: Required, max 255 chars
- **Parent ID**: Optional, must be valid category in same site

**Validation:**
- Real-time slug validation (check uniqueness)
- Parent category validation (must exist in same site)
- Prevent circular references (category cannot be its own parent)

#### Error Handling Approach
- **409 Conflict**: Slug already exists - show inline error
- **400 Bad Request**: Invalid parent category - show error message
- **400 Bad Request**: Cannot delete category with subcategories - show error

#### User Experience Flow
1. **List Categories**:
   - Show hierarchical tree view
   - Expand/collapse parent categories
   - Show product count (if available)
   - Actions: Edit, Delete, Add Child
2. **Create Category**:
   - Click "Create Category" or "Add Child"
   - Open form modal
   - Enter slug, name, select parent (optional)
   - Real-time validation
   - Submit → Show loading → Success → Refresh list
3. **Edit Category**:
   - Click edit button
   - Pre-populate form
   - Same validation as create
   - Submit → Show loading → Success → Refresh list
4. **Delete Category**:
   - Click delete button
   - Show confirmation dialog
   - Check if has subcategories (prevent deletion)
   - Confirm → Show loading → Success → Refresh list

#### Testing Strategy
- Test category CRUD operations
- Test hierarchy display
- Test parent validation
- Test deletion with subcategories
- Test circular reference prevention

**Implementation Steps:**
1. Create categories API endpoints
2. Create category list component
3. Create category tree component
4. Create category form component
5. Implement hierarchy query
6. Implement CRUD mutations
7. Add parent category validation
8. Add hierarchy display
9. Test all operations

---

### Feature 6: Product Management

**Priority:** P1 (Core functionality)

#### Component Structure
```
features/products/
├── components/
│   ├── ProductList.tsx       # List view with filters
│   ├── ProductForm.tsx       # Create/Edit form
│   ├── ProductFilters.tsx    # Filter component
│   ├── ProductImageUpload.tsx # Image upload for products
│   ├── ProductImageGallery.tsx # Image gallery/selector
│   └── DeleteProductDialog.tsx
├── hooks/
│   ├── useProducts.ts        # List query with filters
│   ├── useProduct.ts         # Single product query
│   ├── useCreateProduct.ts   # Create mutation
│   ├── useUpdateProduct.ts   # Update mutation
│   └── useDeleteProduct.ts   # Delete mutation
└── types.ts
```

#### API Integration Points
- `GET /api/products?tenantId={id}&siteId={id}&categoryId={id}` - List products
- `GET /api/products/{id}` - Get single product
- `POST /api/products` - Create product
- `PUT /api/products/{id}` - Update product
- `DELETE /api/products/{id}` - Delete product

**Note:** Product images are handled via:
- `mainImageId` field in product (optional)
- `productImages` junction table (for multiple images)
- Image upload via `POST /api/images`

#### State Management Needs
- **TanStack Query**: Products list, product detail, mutations, categories list (for dropdown)
- **Zustand**: Selected site context, filter state

#### Form Validation Requirements
- **Title**: Required, max 255 chars
- **Slug**: Required, unique per site, URL-safe
- **Description**: Optional
- **Category ID**: Optional (defaults to "Main" category)
- **Status**: Required, enum: draft/active/archived
- **Main Image ID**: Optional, valid image ID
- **Image IDs**: Optional array, valid image IDs

**Validation:**
- Real-time slug validation
- Category selection validation
- Image ID validation

#### Error Handling Approach
- **400 Bad Request**: Invalid category - show error message
- **409 Conflict**: Slug already exists - show inline error
- **404 Not Found**: Product not found - redirect to list

#### User Experience Flow
1. **List Products**:
   - Table view with columns: Title, Slug, Category, Status, Image, Actions
   - Filters: By category, by status
   - Search: By title or slug
   - Sorting: By date, title, status
   - Actions: Edit, Delete, View
2. **Create Product**:
   - Click "Create Product"
   - Open form page
   - Enter title, slug, description
   - Select category (dropdown, default to "Main")
   - Select status (draft/active/archived)
   - Upload/select images
   - Set main image
   - Real-time validation
   - Submit → Show loading → Success → Navigate to list
3. **Edit Product**:
   - Click edit button
   - Pre-populate form
   - Update images (add/remove/reorder)
   - Change category
   - Submit → Show loading → Success → Refresh
4. **Delete Product**:
   - Click delete button
   - Show confirmation dialog
   - Confirm → Show loading → Success → Refresh list

#### Image Management (for Products)
- **Upload Images**: Use image upload component
- **Select Main Image**: From uploaded images
- **Image Gallery**: Display product images
- **Image Ordering**: Drag-and-drop reordering (future enhancement)
- **Remove Images**: Remove from product

#### Testing Strategy
- Test product CRUD operations
- Test category assignment (default to Main)
- Test image upload and association
- Test filters and search
- Test status changes

**Implementation Steps:**
1. Create products API endpoints
2. Create product list component
3. Create product form component
4. Create image upload/selector component
5. Implement filters and search
6. Implement CRUD mutations
7. Implement image association
8. Add category dropdown
9. Test all operations

**Questions/Assumptions:**
- **Q1**: How are product images associated? Via `mainImageId` and `productImages` table?
- **Q2**: Can we update product images via product update endpoint, or separate endpoint needed?

---

### Feature 7: Image Management

**Priority:** P1 (Required for product/site images)

#### Component Structure
```
features/images/
├── components/
│   ├── ImageLibrary.tsx      # Main gallery view
│   ├── ImageUpload.tsx       # Upload component (reusable)
│   ├── ImageGallery.tsx      # Grid view of images
│   ├── ImageCard.tsx         # Single image card
│   ├── ImageDetails.tsx      # Image details modal
│   └── ImageUploadZone.tsx   # Drag-and-drop zone
├── hooks/
│   ├── useImages.ts          # List query
│   ├── useImageUpload.ts     # Upload mutation
│   ├── useImageDelete.ts     # Delete mutation (if implemented)
│   └── useImageUsage.ts      # Check where image is used
└── types.ts
```

#### API Integration Points
- `POST /api/images?tenantId={id}&siteId={id}` - Upload image (multipart/form-data)
- `GET /api/images?tenantId={id}&siteId={id}` - List images
- `GET /api/images/raw/{id}` - Display image
- `DELETE /api/images/{id}` - Delete image (may need implementation)

#### State Management Needs
- **TanStack Query**: Images list, upload mutation, delete mutation
- **Zustand**: Selected site context

#### Form Validation Requirements
- **File Type**: Images only (jpg, png, webp, etc.)
- **File Size**: Check backend limits (assume 10MB default)
- **Multiple Files**: Support batch upload

#### Error Handling Approach
- **400 Bad Request**: Invalid file type - show error
- **413 Payload Too Large**: File too large - show error
- **Upload Progress**: Show progress bar for large files
- **Network Errors**: Show error with retry option

#### User Experience Flow
1. **Image Gallery**:
   - Grid view with thumbnails
   - Show: Thumbnail, name, size, upload date
   - Click to view full-size
   - Actions: Delete, View Details
2. **Upload Images**:
   - Drag-and-drop zone
   - Click to select files
   - Multiple file selection
   - Upload progress indicator
   - Preview before upload
   - Upload → Show progress → Success → Refresh gallery
3. **Image Details**:
   - View full-size image
   - Show metadata (name, size, upload date)
   - Show usage (which products/categories use it)
   - Delete option
4. **Image Usage**:
   - Check products using image
   - Check categories using image
   - Check site settings using image
   - Warn before deletion if in use

#### Testing Strategy
- Test image upload (single and multiple)
- Test image display
- Test image deletion
- Test file type validation
- Test file size validation

**Implementation Steps:**
1. Create images API endpoints
2. Create image upload component (reusable)
3. Create image gallery component
4. Create image details component
5. Implement upload mutation with progress
6. Implement list query
7. Add drag-and-drop functionality
8. Add image usage tracking (if endpoint available)
9. Test upload and display

**Questions/Assumptions:**
- **Q1**: Is image deletion endpoint implemented? If not, need to implement.
- **Q2**: What is the maximum file size for uploads?
- **Q3**: What image formats are supported?
- **Q4**: Is there an endpoint to check image usage (which products use this image)?

---

## Phase 3: Technical Decisions

### 3.1 Directory Structure

**Rationale:**
- **Feature-based organization**: Group related components, hooks, and types together
- **Shared components**: Common UI components in `components/ui` and `components/common`
- **API layer**: Separate API client and endpoints for clear separation
- **Type safety**: Centralized types matching backend schemas

### 3.2 Naming Conventions

**Files:**
- Components: `PascalCase.tsx` (e.g., `ProductList.tsx`)
- Hooks: `camelCase.ts` with `use` prefix (e.g., `useProducts.ts`)
- Types: `camelCase.ts` (e.g., `types.ts` or `api.ts`)
- Utils: `camelCase.ts` (e.g., `utils.ts`)

**Components:**
- Function components with PascalCase
- Props interfaces: `ComponentNameProps` (e.g., `ProductListProps`)

**Variables/Functions:**
- camelCase for variables and functions
- UPPER_SNAKE_CASE for constants

### 3.3 Component Patterns

**Composition Pattern:**
- Prefer composition over inheritance
- Small, focused components
- Compound components for complex UI (e.g., Dialog, Form)

**Hooks Pattern:**
- Custom hooks for reusable logic
- Separate hooks for queries and mutations
- Use TanStack Query hooks directly in components

**Example:**
```typescript
// Component uses hooks
function ProductList() {
  const { data, isLoading } = useProducts();
  const { mutate: deleteProduct } = useDeleteProduct();
  // ...
}

// Hook encapsulates query logic
function useProducts(filters) {
  return useQuery({
    queryKey: ['products', filters],
    queryFn: () => productsApi.list(filters),
  });
}
```

### 3.4 API Client Implementation Details

**Base Client:**
```typescript
// src/api/client.ts
- createApiClient() function
- Base URL from config
- Request interceptor: Add auth token
- Response interceptor: Handle errors, refresh token
- Type-safe request/response
```

**Endpoint Structure:**
```typescript
// src/api/products.ts
export const productsApi = {
  list: (filters) => apiClient.get('/api/products', { params: filters }),
  get: (id) => apiClient.get(`/api/products/${id}`),
  create: (data) => apiClient.post('/api/products', data),
  update: (id, data) => apiClient.put(`/api/products/${id}`, data),
  delete: (id) => apiClient.delete(`/api/products/${id}`),
};
```

**Error Handling:**
- Consistent error format
- Network error handling
- Token expiration handling
- Retry logic for transient errors

### 3.5 Form Handling Approach

**React Hook Form + Zod:**
- Use React Hook Form for form state management
- Use Zod for validation (match backend schemas exactly)
- Integrate with shadcn/ui Form components

**Pattern:**
```typescript
const form = useForm({
  resolver: zodResolver(ProductSchema),
  defaultValues: {...},
});

// Submit handler
const onSubmit = async (data) => {
  await createProduct.mutateAsync(data);
};
```

**Benefits:**
- Type-safe forms
- Minimal re-renders
- Easy validation
- Matches backend validation

### 3.6 Image Upload Component Design

**Reusable Component:**
```typescript
<ImageUpload
  siteId={siteId}
  tenantId={tenantId}
  onUploadComplete={(imageId) => {...}}
  multiple={false}
  maxSize={10 * 1024 * 1024} // 10MB
  acceptedTypes={['image/jpeg', 'image/png', 'image/webp']}
/>
```

**Features:**
- Drag-and-drop
- Click to select
- Preview before upload
- Progress indicator
- Error handling
- File validation

### 3.7 Routing Strategy

**React Router v6:**
- File-based route definitions
- Protected routes wrapper
- Nested routes for site-scoped pages

**Route Structure:**
```typescript
/                    # Landing/Login
/dashboard           # Dashboard
/sites               # Sites list
/sites/:id           # Site detail
/sites/:id/settings  # Site settings
/sites/:id/categories # Categories (scoped to site)
/sites/:id/products  # Products (scoped to site)
/sites/:id/images    # Images (scoped to site)
```

**Protected Route Wrapper:**
```typescript
<ProtectedRoute>
  <Dashboard />
</ProtectedRoute>
```

### 3.8 Error Boundary Implementation

**Error Boundary Component:**
- Catch React errors
- Display user-friendly error message
- Log errors (for production error tracking)
- Provide retry option

**Implementation:**
- Class component (React Error Boundary)
- Wrap main app routes
- Show fallback UI on error

---

## Phase 4: Development Workflow

### 4.1 Task Structure

**Development Order:**
1. **Foundation** (Phase 1): Setup, API client, auth store
2. **Authentication** (Feature 1): Login, register, token management
3. **Dashboard** (Feature 2): Overview, site list
4. **Sites** (Feature 3): Site CRUD
5. **Site Settings** (Feature 4): Settings, image upload
6. **Categories** (Feature 5): Category management
7. **Products** (Feature 6): Product management
8. **Images** (Feature 7): Image library

### 4.2 Feature Dependencies

**Dependency Graph:**
```
Foundation
  ↓
Authentication
  ↓
Dashboard
  ↓
Sites ──→ Site Settings
  ↓
Categories
  ↓
Products (depends on Categories)
  ↓
Images (used by Products and Site Settings)
```

**Critical Path:**
- Foundation → Auth → Dashboard → Sites → Categories → Products

### 4.3 Testing Approach

**Unit Tests:**
- Form validation
- Utility functions
- API client functions
- Zustand stores

**Integration Tests:**
- API integration
- Form submissions
- Navigation flows

**E2E Tests (Optional):**
- Complete user workflows
- Authentication flow
- CRUD operations

**Testing Tools:**
- **Vitest**: Unit and integration tests
- **React Testing Library**: Component tests
- **MSW (Mock Service Worker)**: API mocking
- **Playwright** (optional): E2E tests

### 4.4 Verifying Against Local Backend

**Development Setup:**
1. Start backend: `cd ../shop-edge && npm run dev`
2. Verify backend running: `http://localhost:8787/api/health`
3. Start frontend: `npm run dev`
4. Test API connection: Check network tab in browser

**Testing Checklist:**
- [ ] Backend API responds at `http://localhost:8787`
- [ ] Swagger UI accessible at `http://localhost:8787/api/docs`
- [ ] Frontend can connect to backend
- [ ] Authentication flow works
- [ ] All endpoints return expected responses
- [ ] Error handling works correctly

**API Testing:**
- Use Swagger UI for endpoint testing
- Test with curl/Postman
- Verify request/response formats match schemas

---

## Phase 5: Production Readiness

### 5.1 Environment Variable Configuration

**Production Environment:**
- Set `VITE_API_BASE_URL` to production Cloudflare Workers URL
- Configure any other production-specific variables
- Ensure `.env.production` is not committed to git

**Build-Time Variables:**
- Vite injects `VITE_*` variables at build time
- Use environment-specific builds:
  ```bash
  npm run build  # Uses .env.production
  npm run build:dev  # Uses .env.development (if configured)
  ```

### 5.2 Build and Deployment Strategy

**Build Process:**
1. Install dependencies: `npm install`
2. Run tests: `npm test`
3. Build: `npm run build`
4. Output: `dist/` directory

**Deployment Options:**
- **Vercel**: Easy deployment, automatic previews
- **Netlify**: Similar to Vercel
- **Cloudflare Pages**: Integrates with Cloudflare Workers backend
- **Static Hosting**: Any static hosting service

**Deployment Steps:**
1. Build production bundle
2. Set environment variables in hosting platform
3. Deploy to hosting platform
4. Verify deployment
5. Test all functionality

### 5.3 Production Optimizations

**Code Optimizations:**
- Code splitting (React lazy, route-based)
- Tree shaking (remove unused code)
- Minification (via Vite)
- Asset optimization (images, fonts)

**Performance:**
- React Query caching (reduce API calls)
- Image optimization (lazy loading, responsive images)
- Bundle size optimization
- Lighthouse audit and fixes

**Monitoring:**
- Error tracking (Sentry, LogRocket)
- Analytics (optional)
- Performance monitoring

### 5.4 Security Considerations

**Token Storage:**
- **Development**: localStorage (for debugging)
- **Production**: Consider httpOnly cookies (requires backend support)

**Security Best Practices:**
- Never commit tokens to git
- Use HTTPS in production
- Validate all user inputs
- Sanitize data before display
- Implement CSRF protection (if using cookies)
- Rate limiting on client side (additional to backend)

**Headers:**
- Set appropriate CORS headers (backend)
- Content Security Policy (CSP)
- X-Frame-Options
- X-Content-Type-Options

---

## Questions & Assumptions

### Backend API Questions

1. **Site Settings API**: Are `GET/PUT /api/sites/{id}/settings` endpoints implemented? If not, need to implement first.
2. **Image Deletion**: Is `DELETE /api/images/{id}` endpoint implemented? If not, need to implement.
3. **Image Usage**: Is there an endpoint to check where an image is used (products, categories, site settings)? If not, may need to implement or query multiple endpoints.
4. **Product Images**: How are product images associated exactly? Via `mainImageId` and `productImages` junction table? Can we update via product update endpoint?
5. **File Size Limits**: What is the maximum file size for image uploads?
6. **Image Formats**: What image formats are supported? (jpg, png, webp, gif, etc.)
7. **Production URL**: What is the production Cloudflare Workers URL?
8. **CORS Configuration**: Are CORS settings configured for production domain?

### Assumptions

1. **Default Category**: "Main" category is auto-created when site is created (confirmed in backend code).
2. **Product Categories**: Products default to "Main" category if `categoryId` not provided (confirmed in backend code).
3. **Token Refresh**: Automatic token refresh should happen proactively (1 minute before expiration).
4. **Site Context**: Users will select a site from the dashboard, and all subsequent operations are scoped to that site.
5. **Role Permissions**: Owner role required for site delete/update (confirmed in backend code).
6. **Multi-tenancy**: All operations are automatically scoped to authenticated user's tenant (confirmed in backend code).

---

## Implementation Timeline Estimate

**Phase 1: Foundation** - 2-3 days
- Project setup, API client, auth store, routing

**Phase 2: Core Features**
- Authentication: 2-3 days
- Dashboard: 1-2 days
- Site Management: 3-4 days
- Site Settings: 2-3 days
- Category Management: 3-4 days
- Product Management: 4-5 days
- Image Management: 3-4 days

**Phase 3-5: Polish & Production** - 2-3 days
- Error handling, testing, optimization, deployment

**Total Estimated Time**: 20-30 days (depending on complexity and testing depth)

---

## Next Steps

1. **Review and Approve Plan**: Review this plan and provide feedback
2. **Clarify Questions**: Answer backend API questions listed above
3. **Set Up Project**: Initialize project with selected tech stack
4. **Begin Implementation**: Start with Phase 1 (Foundation)
5. **Iterative Development**: Implement features one by one, testing as we go
6. **Continuous Testing**: Test against local backend throughout development

---

## Conclusion

This implementation plan provides a comprehensive roadmap for building the admin panel. The plan prioritizes core functionality while maintaining clean architecture, type safety, and best practices. Each feature is broken down into implementable steps with clear dependencies and testing strategies.

The plan is flexible and can be adjusted based on feedback, timeline constraints, or changing requirements. The modular approach allows for iterative development and testing throughout the process.

