# Admin Panel Development Prompt

## Project Overview

Build a modern, multi-tenant admin panel for managing e-commerce sites. This is **NOT** the customer-facing e-commerce storefront, but rather the administrative dashboard where tenants log in to manage their sites, categories, products, and images.

## Tech Stack Context

### Backend API
- **Framework**: Hono.js with OpenAPI (Cloudflare Workers)
- **Database**: Cloudflare D1 (SQLite) with Drizzle ORM
- **Storage**: Cloudflare R2 for images
- **Authentication**: JWT-based (Bearer tokens)
- **Base URL**: `http://localhost:8787` (development) or your deployed Cloudflare Workers URL
- **API Documentation**: Available at `/api/docs` (Swagger UI)

### Backend Codebase Structure
The backend API is located in a nearby directory. **You should analyze the backend codebase directly** to understand the API structure and endpoints.

**Backend Repository Directory:**
```
/Users/mikebugden/ProgrammingProjects/e-commerce/shop-edge
```

**Key Files to Analyze in the Backend Repository:**
- `src/auth/routes/auth.ts` - Authentication endpoints (login, register, refresh, logout, etc.)
- `src/tenants/routes/tenants.ts` - Tenant management endpoints
- `src/sites/index.ts` - Site management endpoints (CRUD operations)
- `src/catagories/routes/categories.ts` - Category endpoints (with hierarchy support)
- `src/products/routes/products.ts` - Product endpoints (CRUD operations)
- `src/images/routes/images.ts` - Image upload/management endpoints
- `src/lib/validation/schemas.ts` - Zod schemas for request/response validation (use these for exact field requirements)
- `src/db/schema.ts` - Database schema definitions (understand relationships and constraints)
- `API_DOCUMENTATION.md` - Complete API documentation with examples (primary reference)
- `wrangler.toml` - Cloudflare Workers configuration

**Important**: Before implementing any feature, analyze the relevant route files in the backend repository to understand:
- Exact endpoint paths and HTTP methods
- Request/response schemas from `src/lib/validation/schemas.ts`
- Authentication requirements
- Error response formats
- Any business logic or validation rules

**Note**: Development will be done on the same computer with the admin panel in a nearby directory. The backend API will be running locally during development at `http://localhost:8787`.

### Frontend Recommendations
- **Framework**: React, Next.js, or Vue.js (your choice)
- **UI Library**: Tailwind CSS + shadcn/ui, Material-UI, or similar
- **State Management**: React Query/TanStack Query, Zustand, or Redux
- **HTTP Client**: Axios, Fetch API, or TanStack Query
- **Form Handling**: React Hook Form, Formik, or similar
- **Routing**: React Router or Next.js routing

## Environment Configuration

### Development vs Production

The admin panel should support seamless transitions between development and production environments. Use environment variables to configure the API base URL.

#### Environment Variables Setup

Create environment configuration files:

**`.env.development`** (for local development):
```env
VITE_API_BASE_URL=http://localhost:8787
# or
REACT_APP_API_BASE_URL=http://localhost:8787
# or
NEXT_PUBLIC_API_BASE_URL=http://localhost:8787
```

**`.env.production`** (for production):
```env
VITE_API_BASE_URL=https://your-workers-url.workers.dev
# or
REACT_APP_API_BASE_URL=https://your-workers-url.workers.dev
# or
NEXT_PUBLIC_API_BASE_URL=https://your-workers-url.workers.dev
```

**`.env.local`** (gitignored, for local overrides):
```env
# Override any environment variables here
# This file should not be committed to git
```

#### Environment-Aware API Client

Create a centralized API client that automatically uses the correct base URL:

```typescript
// Example: src/lib/api/client.ts
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 
                     process.env.REACT_APP_API_BASE_URL || 
                     process.env.NEXT_PUBLIC_API_BASE_URL ||
                     'http://localhost:8787';

export const apiClient = {
  baseURL: API_BASE_URL,
  // ... rest of API client configuration
};
```

#### Configuration Best Practices

1. **Use Vite/Next.js environment variables**: Use framework-specific env variable prefixes
   - Vite: `VITE_*`
   - Create React App: `REACT_APP_*`
   - Next.js: `NEXT_PUBLIC_*`

2. **Fallback to localhost**: Default to `http://localhost:8787` if no env var is set

3. **Type-safe configuration**: Create a config object with TypeScript types

4. **Runtime detection**: Optionally detect environment at runtime:
   ```typescript
   const isDevelopment = import.meta.env.DEV || process.env.NODE_ENV === 'development';
   const API_BASE_URL = isDevelopment 
     ? 'http://localhost:8787' 
     : import.meta.env.VITE_API_BASE_URL;
   ```

### Production Deployment Considerations

1. **API Base URL**: Set the production API URL as an environment variable during build/deployment
2. **Token Storage**: Use httpOnly cookies in production (more secure than localStorage)
3. **CORS**: Ensure backend CORS is configured for production domain
4. **HTTPS**: Always use HTTPS in production
5. **Error Tracking**: Implement error tracking (Sentry, etc.) for production
6. **Analytics**: Consider adding analytics for production usage

### Development Workflow

1. **Local Backend**: Start the backend API locally using `npm run dev` or `./scripts/start.sh dev`
2. **Local Frontend**: Start the admin panel with `npm run dev`
3. **Hot Reload**: Both should support hot reload for rapid development
4. **API Documentation**: Access Swagger UI at `http://localhost:8787/api/docs` during development

### Production Deployment Checklist

- [ ] Set production API base URL in environment variables
- [ ] Configure CORS on backend for production domain
- [ ] Update token storage strategy (httpOnly cookies recommended)
- [ ] Enable HTTPS/SSL
- [ ] Set up error tracking
- [ ] Configure production build optimizations
- [ ] Test API connectivity from production domain
- [ ] Verify image uploads work with production R2 bucket
- [ ] Test authentication flow end-to-end

## Authentication Flow

### Initial Setup
1. **Register Tenant**: `POST /api/tenants/register`
   - Creates a new tenant and owner user
   - Returns `accessToken` and `refreshToken`
   - Store tokens in localStorage/sessionStorage

2. **Login**: `POST /api/auth/login`
   - Returns `accessToken` and `refreshToken`
   - Store tokens securely

3. **Token Management**:
   - Access tokens expire in 15 minutes
   - Refresh tokens expire in 7 days
   - Use `POST /api/auth/refresh` to get new tokens
   - Include `Authorization: Bearer <accessToken>` header in all authenticated requests

### Authentication Endpoints
- `POST /api/tenants/register` - Register new tenant (no auth required)
- `POST /api/auth/login` - Login (no auth required)
- `POST /api/auth/refresh` - Refresh access token (no auth required)
- `GET /api/auth/me` - Get current user profile (auth required)
- `POST /api/auth/logout` - Logout (auth required)
- `POST /api/auth/change-password` - Change password (auth required)

## Core Workflow

### 1. Login/Create Tenant
**Location**: Landing page or login page

**Features**:
- Login form with email/password
- Registration form for new tenants
  - Tenant name
  - Email (becomes owner user)
  - Password (must meet requirements: 8+ chars, uppercase, lowercase, number, special char)
- Password reset functionality (if implemented)
- Token storage and automatic refresh
- Redirect to dashboard after successful login

**API Calls**:
- `POST /api/tenants/register`
- `POST /api/auth/login`
- `GET /api/auth/me` (on app load to verify token)

---

### 2. Dashboard/Overview
**Location**: Main dashboard after login

**Features**:
- Display tenant information
- List all sites for the tenant
- Quick stats (number of sites, products, etc.)
- Recent activity feed (optional)
- Navigation sidebar/menu

**API Calls**:
- `GET /api/auth/me` - Get user and tenant info
- `GET /api/sites` - List all sites

---

### 3. Site Management
**Location**: Sites page/section

**Features**:
- **List Sites**: Display all sites in a table/card grid
  - Show: Site name/title, slug, URL, creation date
  - Actions: Edit, Delete, Manage (enter site)
- **Create Site**: Modal or form page
  - Fields: `slug` (required), `title` (optional), `url` (optional)
  - Validation: Slug must be unique per tenant
- **Edit Site**: Update site details
  - Same fields as create
- **Delete Site**: With confirmation dialog
- **Site Settings**: Manage site-specific settings
  - Site title, logo image upload, theme settings
  - Link to site settings page

**API Calls**:
- `GET /api/sites` - List sites
- `GET /api/sites/{id}` - Get single site
- `POST /api/sites` - Create site
- `PUT /api/sites/{id}` - Update site (owner only)
- `DELETE /api/sites/{id}` - Delete site (owner only)

**Note**: When a site is created, a default "Main" category is automatically created.

---

### 4. Site Settings Management
**Location**: Site settings page (within a site)

**Features**:
- **Site Image Upload**: Upload and set main site image
  - Upload image using `/api/images` endpoint
  - Store `imageId` in site settings
  - Display current site image with preview
  - Ability to replace/remove image
- **Site Configuration**:
  - Site title
  - Logo image (via `logoImageId` in site settings)
  - Theme settings
  - Custom configuration (JSON editor or structured form)

**API Calls**:
- `POST /api/images` - Upload site image
  - Query params: `tenantId`, `siteId`, optional `name`
  - Form-data: `file` field
- `GET /api/images?tenantId={id}&siteId={id}` - List images for site
- Note: Site settings API endpoints may need to be created (see backend schema)

**Database Schema** (from backend):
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

---

### 5. Category Management (within a Site)
**Location**: Categories page (scoped to a selected site)

**Features**:
- **List Categories**: Display all categories for the site
  - Show: Name, slug, parent category, product count
  - Hierarchical/tree view support
  - Actions: Edit, Delete, Add Child Category
- **Create Category**: Form or modal
  - Fields: `slug` (required), `name` (required), `parentId` (optional)
  - Validation: Slug must be unique per site
  - Parent category selector (dropdown)
- **Edit Category**: Update category details
- **Delete Category**: With confirmation
  - Check if category has products (handle restriction)
- **Category Hierarchy**: Visual tree structure
  - Drag-and-drop reordering (optional)
  - Expand/collapse parent categories

**API Calls**:
- `GET /api/categories?siteId={id}` - List categories
- `GET /api/categories/{id}` - Get single category
- `GET /api/categories/hierarchy/{siteId}` - Get hierarchical structure
- `POST /api/categories` - Create category
- `PUT /api/categories/{id}` - Update category
- `DELETE /api/categories/{id}` - Delete category

**Note**: Categories support hierarchical structure via `parentId`.

---

### 6. Product Management (within a Site)
**Location**: Products page (scoped to a selected site)

**Features**:
- **List Products**: Table or card grid
  - Show: Title, slug, category, status (draft/active/archived), image thumbnail
  - Filters: By category, by status
  - Search: By title or slug
  - Sorting: By date, title, status
  - Actions: Edit, Delete, View
- **Create Product**: Form page
  - Fields:
    - `title` (required)
    - `slug` (required, unique per site)
    - `description` (optional, rich text editor)
    - `categoryId` (required, dropdown of categories)
    - `status` (dropdown: draft/active/archived, default: draft)
    - `mainImageId` (optional, image upload/selector)
    - `imageIds[]` (optional, multiple image upload/selector)
  - Image upload: Use image upload component
  - Real-time slug validation
  - Preview mode
- **Edit Product**: Same form as create, pre-populated
  - Update images (add/remove/reorder)
  - Change category
- **Delete Product**: With confirmation
- **Product Images**: 
  - Upload multiple images
  - Set main/featured image
  - Reorder images (position)
  - Add alt text to images
  - Remove images

**API Calls**:
- `GET /api/products?tenantId={id}&siteId={id}` - List products
- `GET /api/products/{id}` - Get single product
- `POST /api/products` - Create product
  - Body: `{ siteId, slug, title, description, status, categoryId, mainImageId?, imageIds?[] }`
- `PUT /api/products/{id}` - Update product
- `DELETE /api/products/{id}` - Delete product

**Image Management** (for products):
- `POST /api/images` - Upload image
  - Query: `tenantId`, `siteId`, optional `name`
  - Body: `multipart/form-data` with `file` field
  - Returns: `{ image: { id, tenantId, siteId, r2Key, name, contentType, sizeBytes, createdAt } }`
- `GET /api/images?tenantId={id}&siteId={id}` - List images for site
- `GET /api/images/raw/{id}` - Get image bytes (for display)

**Note**: Products must have exactly one category. If `categoryId` is not provided, product is assigned to "Main" category.

---

### 7. Image Management (within a Site)
**Location**: Media/Images library page (scoped to a selected site)

**Features**:
- **Image Gallery**: Grid view of all uploaded images
  - Show: Thumbnail, name, size, upload date
  - Filter: By upload date, file type
  - Search: By name
  - Bulk actions: Delete multiple
- **Upload Images**: 
  - Drag-and-drop upload area
  - Multiple file selection
  - Upload progress indicator
  - Preview before upload
  - Image validation (file type, size limits)
- **Image Details**: 
  - View full-size image
  - Edit metadata (name, alt text)
  - See where image is used (products, categories, site settings)
  - Delete image (with usage check)
- **Image Usage**: Show which products/categories use each image

**API Calls**:
- `POST /api/images` - Upload image(s)
- `GET /api/images?tenantId={id}&siteId={id}` - List images
- `GET /api/images/raw/{id}` - Display image
- Note: Delete endpoint may need to be implemented

---

## UI/UX Requirements

### Design Principles
- **Clean and Modern**: Professional admin interface
- **Responsive**: Works on desktop, tablet, and mobile
- **Intuitive Navigation**: Clear hierarchy and breadcrumbs
- **Fast Loading**: Optimistic updates, loading states
- **Error Handling**: User-friendly error messages
- **Confirmation Dialogs**: For destructive actions

### Key UI Components Needed
1. **Authentication Pages**: Login, Register
2. **Dashboard**: Overview with stats and quick actions
3. **Navigation**: Sidebar or top nav with site switcher
4. **Data Tables**: Sortable, filterable, paginated
5. **Forms**: Create/Edit modals or pages
6. **Image Uploader**: Drag-and-drop with preview
7. **Image Gallery**: Grid view with thumbnails
8. **Category Tree**: Hierarchical display
9. **Confirmation Dialogs**: For delete actions
10. **Toast Notifications**: Success/error messages
11. **Loading States**: Skeleton loaders, spinners

### Site Context/Scope
- **Site Switcher**: Header dropdown to switch between sites
- **Breadcrumbs**: Show current site context
- **Scoped Actions**: All category/product/image operations are scoped to selected site

---

## Implementation Priorities

### Phase 1: Core Authentication & Site Management
1. Login/Register pages
2. Token management and refresh logic
3. Dashboard with site list
4. Site CRUD operations
5. Site settings page with image upload

### Phase 2: Category Management
1. Category list view
2. Category create/edit forms
3. Category hierarchy display
4. Category CRUD operations

### Phase 3: Product Management
1. Product list view with filters
2. Product create/edit forms
3. Image upload integration
4. Product CRUD operations

### Phase 4: Image Management
1. Image library/gallery
2. Image upload component
3. Image usage tracking
4. Image management operations

### Phase 5: Polish & Enhancements
1. Search and advanced filtering
2. Bulk operations
3. Analytics/dashboard stats
4. Export functionality
5. Mobile optimization

---

## API Request/Response Examples

### Authentication
```javascript
// Login
POST /api/auth/login
Body: { "email": "user@example.com", "password": "Password123!" }
Response: {
  "accessToken": "jwt_token",
  "refreshToken": "refresh_token",
  "user": { "id": "...", "tenantId": "...", "email": "...", "role": "owner" },
  "tenant": { "id": "...", "name": "..." }
}

// All authenticated requests
Headers: { "Authorization": "Bearer <accessToken>" }
```

### Sites
```javascript
// List sites
GET /api/sites
Response: { "sites": [{ "id": "...", "slug": "...", "title": "...", ... }] }

// Create site
POST /api/sites
Body: { "slug": "my-store", "title": "My Store", "url": "https://..." }
Response: { "site": { "id": "...", ... } }
```

### Categories
```javascript
// List categories
GET /api/categories?siteId={siteId}
Response: { "categories": [{ "id": "...", "slug": "...", "name": "...", "parentId": null }] }

// Create category
POST /api/categories
Body: { "siteId": "...", "slug": "electronics", "name": "Electronics", "parentId": null }
Response: { "category": { "id": "...", ... } }
```

### Products
```javascript
// List products
GET /api/products?tenantId={tenantId}&siteId={siteId}
Response: { "products": [{ "id": "...", "title": "...", "status": "draft", ... }] }

// Create product
POST /api/products
Body: {
  "siteId": "...",
  "slug": "product-slug",
  "title": "Product Name",
  "description": "Description",
  "status": "draft",
  "categoryId": "...",
  "mainImageId": "...", // optional
  "imageIds": ["...", "..."] // optional
}
Response: { "product": { "id": "...", ... } }
```

### Images
```javascript
// Upload image
POST /api/images?tenantId={tenantId}&siteId={siteId}
Content-Type: multipart/form-data
Body: FormData with "file" field
Response: { "image": { "id": "...", "r2Key": "...", "name": "...", ... } }

// List images
GET /api/images?tenantId={tenantId}&siteId={siteId}
Response: { "images": [{ "id": "...", "name": "...", ... }] }

// Get image (for display)
GET /api/images/raw/{imageId}
Response: Image bytes (binary)
```

---

## Error Handling

### Common Error Responses
- `400 Bad Request`: Invalid request data
- `401 Unauthorized`: Missing or invalid token
- `403 Forbidden`: Insufficient permissions
- `404 Not Found`: Resource not found
- `409 Conflict`: Duplicate slug/name
- `500 Internal Server Error`: Server error

### Error Response Format
```json
{
  "error": "Error message",
  "details": "Additional details (optional)"
}
```

### Handling Strategy
- Show user-friendly error messages
- Handle token expiration (auto-refresh)
- Retry failed requests where appropriate
- Display validation errors inline in forms

---

## Security Considerations

1. **Token Storage**: Store tokens securely (consider httpOnly cookies for production)
2. **Token Refresh**: Implement automatic token refresh before expiration
3. **CSRF Protection**: If using cookies, implement CSRF tokens
4. **Input Validation**: Validate all user inputs
5. **File Upload Limits**: Validate file types and sizes
6. **Rate Limiting**: Handle rate limit errors gracefully

---

## Testing Recommendations

1. **Authentication Flow**: Test login, register, logout, token refresh
2. **Site Management**: CRUD operations, validation
3. **Category Management**: Hierarchy, validation, cascade deletes
4. **Product Management**: CRUD, image uploads, validation
5. **Image Management**: Upload, display, deletion
6. **Error Scenarios**: Network errors, validation errors, permission errors

---

## Additional Notes

1. **Backend Endpoints**: Some endpoints may need to be implemented (site settings CRUD, image deletion, etc.)
2. **Image Display**: Use `/api/images/raw/{id}` to display images in the UI
3. **Multi-tenancy**: All operations are automatically scoped to the authenticated user's tenant
4. **Site Isolation**: Categories, products, and images are scoped to sites
5. **Default Category**: Each site automatically gets a "Main" category
6. **Role-based Access**: Owner role required for some operations (site delete, etc.)

---

## Deliverables

1. **Working Admin Panel** with all core features
2. **Responsive Design** that works on all devices
3. **Error Handling** throughout the application
4. **Loading States** for all async operations
5. **Environment Configuration** with seamless dev/prod switching
6. **Documentation** for setup and deployment
7. **Code Quality** with proper structure and organization
8. **Production-Ready** configuration and deployment setup

## Project Setup Instructions

### Initial Setup

1. **Create Project Directory** (nearby to backend):
   ```bash
   # Backend is located at:
   /Users/mikebugden/ProgrammingProjects/e-commerce/shop-edge
   
   # Create admin panel in a nearby directory:
   /Users/mikebugden/ProgrammingProjects/e-commerce/shop-edge-admin
   
   # Or your preferred location nearby
   ```

2. **Initialize Frontend Project**:
   ```bash
   # Choose your framework:
   # Next.js:
   npx create-next-app@latest shop-edge-admin --typescript --tailwind --app
   
   # Vite + React:
   npm create vite@latest shop-edge-admin -- --template react-ts
   
   # Or your preferred setup
   ```

3. **Configure Environment**:
   - Create `.env.development` with `http://localhost:8787`
   - Create `.env.production` (leave empty for now, will be set during deployment)
   - Add `.env.local` to `.gitignore`

4. **Set Up API Client**:
   - Create centralized API client with environment-aware base URL
   - Implement token management and automatic refresh
   - Add request/response interceptors for error handling

5. **Verify Backend Connection**:
   - Ensure backend is running on `http://localhost:8787`
   - Test API connection with a simple health check
   - Access Swagger UI at `http://localhost:8787/api/docs` to explore endpoints

### Development Workflow

1. **Start Backend** (in backend directory):
   ```bash
   cd ../shop-edge
   npm run dev
   # or
   ./scripts/start.sh dev
   ```

2. **Start Admin Panel** (in admin directory):
   ```bash
   cd ../shop-edge-admin
   npm run dev
   ```

3. **Both should run simultaneously** with hot reload enabled

### Production Deployment

1. **Build Admin Panel**:
   ```bash
   npm run build
   ```

2. **Set Production Environment Variables**:
   - Set `VITE_API_BASE_URL` (or equivalent) to production Cloudflare Workers URL
   - Configure any other production-specific settings

3. **Deploy**:
   - Deploy to your hosting platform (Vercel, Netlify, Cloudflare Pages, etc.)
   - Ensure environment variables are set in deployment platform
   - Test all functionality with production API

4. **Verify**:
   - Test authentication flow
   - Verify API calls are going to production URL
   - Test image uploads
   - Check error handling

---

## Backend API Analysis

### Backend Repository Location

**Analyze the backend codebase directly at:**
```
/Users/mikebugden/ProgrammingProjects/e-commerce/shop-edge
```

### Where to Find Endpoint Definitions

**IMPORTANT**: Before implementing any feature, read and analyze the relevant files in the backend repository to understand the exact API structure, request/response formats, and validation requirements.

**Key Files to Read:**

1. **Authentication Routes:**
   - Path: `/Users/mikebugden/ProgrammingProjects/e-commerce/shop-edge/src/auth/routes/auth.ts`
   - Endpoints: Login, register, refresh, logout, change password, get current user
   - Read this file to understand authentication flow and token handling

2. **Tenant Management:**
   - Path: `/Users/mikebugden/ProgrammingProjects/e-commerce/shop-edge/src/tenants/routes/tenants.ts`
   - Endpoints: Get tenant, update tenant, manage users
   - Read this file to understand tenant operations

3. **Site Management:**
   - Path: `/Users/mikebugden/ProgrammingProjects/e-commerce/shop-edge/src/sites/index.ts`
   - Endpoints: List sites, get site, create site, update site, delete site
   - Read this file to understand site CRUD operations

4. **Category Management:**
   - Path: `/Users/mikebugden/ProgrammingProjects/e-commerce/shop-edge/src/catagories/routes/categories.ts`
   - Endpoints: List categories, get category, create category, update category, delete category, get hierarchy
   - Read this file to understand category hierarchy and operations

5. **Product Management:**
   - Path: `/Users/mikebugden/ProgrammingProjects/e-commerce/shop-edge/src/products/routes/products.ts`
   - Endpoints: List products, get product, create product, update product, delete product
   - Read this file to understand product operations and image associations

6. **Image Management:**
   - Path: `/Users/mikebugden/ProgrammingProjects/e-commerce/shop-edge/src/images/routes/images.ts`
   - Endpoints: Upload image, list images, get raw image
   - Read this file to understand image upload format and requirements

7. **Validation Schemas:**
   - Path: `/Users/mikebugden/ProgrammingProjects/e-commerce/shop-edge/src/lib/validation/schemas.ts`
   - Contains all Zod schemas for request/response validation
   - **CRITICAL**: Read this file to understand exact field requirements, types, and validation rules for all endpoints

8. **Database Schema:**
   - Path: `/Users/mikebugden/ProgrammingProjects/e-commerce/shop-edge/src/db/schema.ts`
   - Contains all database table definitions
   - Read this file to understand relationships, constraints, and data structure

9. **API Documentation:**
   - Path: `/Users/mikebugden/ProgrammingProjects/e-commerce/shop-edge/API_DOCUMENTATION.md`
   - Complete API reference with examples
   - Use this as the primary reference for endpoint details and testing

### Analysis Workflow

When implementing a new feature:
1. **Read the relevant route file** to understand the endpoint implementation
2. **Check the validation schema** in `src/lib/validation/schemas.ts` for exact request/response formats
3. **Review the database schema** in `src/db/schema.ts` to understand data relationships
4. **Reference API_DOCUMENTATION.md** for complete endpoint documentation
5. **Test against the local backend** running at `http://localhost:8787`

### Questions to Clarify with Backend

Before starting, verify:
1. Are site settings API endpoints implemented? (GET/PUT `/api/sites/{id}/settings`)
2. Is image deletion endpoint implemented? (`DELETE /api/images/{id}`)
3. Are product image associations handled in product create/update? (`mainImageId`, `imageIds`)
4. What is the maximum file size for image uploads?
5. What image formats are supported? (jpg, png, webp, etc.)
6. What is the production Cloudflare Workers URL?
7. Are there any CORS restrictions for production domains?

---

Good luck building the admin panel! Focus on creating a great user experience while maintaining clean, maintainable code.
