# Cloudflare Pages Deployment Guide

This frontend is configured for deployment to Cloudflare Pages as a static Single Page Application (SPA).

## Build Configuration

The project is already set up for static deployment:
- ✅ Vite build outputs to `dist/` directory
- ✅ Static assets (HTML, CSS, JS)
- ✅ Client-side routing (React Router)
- ✅ No server-side dependencies

## Deployment Steps

### Option 1: Via Cloudflare Dashboard

1. **Connect Repository**
   - Go to Cloudflare Dashboard → Pages
   - Click "Create a project"
   - Connect your Git repository (GitHub, GitLab, etc.)

2. **Build Settings**
   - **Framework preset**: Vite (or None)
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
   - **Root directory**: `/` (or leave empty)

3. **Environment Variables**
   - Add `VITE_API_BASE_URL` with your production Cloudflare Workers URL
   - Example: `https://your-api.workers.dev`

4. **Deploy**
   - Cloudflare will automatically build and deploy on every push to main branch

### Option 2: Via Wrangler CLI

```bash
# Install Wrangler (if not already installed)
npm install -g wrangler

# Login to Cloudflare
wrangler login

# Build the project
npm run build

# Deploy to Cloudflare Pages
wrangler pages deploy dist --project-name shop-admin-frontend
```

### Option 3: Via GitHub Actions (CI/CD)

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Cloudflare Pages

on:
  push:
    branches:
      - main

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm ci
      - run: npm run build
      - uses: cloudflare/pages-action@v1
        with:
          apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          accountId: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
          projectName: shop-admin-frontend
          directory: dist
```

## Important Configuration

### SPA Routing

Since this is a Single Page Application, Cloudflare Pages needs to handle client-side routing. Add a `_redirects` file or configure `_headers`:

**Option 1: `public/_redirects` file** (for Cloudflare Pages)
```redirects
/* /index.html 200
```

**Option 2: Cloudflare Pages Functions** (advanced)
Create `functions/_middleware.ts`:
```typescript
export async function onRequest(context: any) {
  const url = new URL(context.request.url);
  
  // If it's not a file (has extension), rewrite to index.html
  if (!url.pathname.includes('.')) {
    return context.env.ASSETS.fetch(
      new URL('/index.html', context.request.url)
    );
  }
  
  return context.next();
}
```

### Environment Variables

Set in Cloudflare Pages dashboard:
- `VITE_API_BASE_URL`: Your production API URL
  - Example: `https://shop-edge-api.your-account.workers.dev`

**Note**: Variables prefixed with `VITE_` are embedded at build time, so you need to:
1. Set the variable in Cloudflare Pages dashboard
2. Rebuild the project (Cloudflare will do this automatically)

### Build Output

The build command creates:
- `dist/index.html` - Main HTML file
- `dist/assets/*.js` - JavaScript bundles
- `dist/assets/*.css` - CSS bundles

All files are static and can be served by Cloudflare Pages.

## Custom Domain

1. Go to Cloudflare Pages → Your Project → Custom domains
2. Add your custom domain
3. Cloudflare will automatically configure DNS

## Preview Deployments

Cloudflare Pages automatically creates preview deployments for:
- Pull requests
- Branch pushes
- Each deployment gets a unique URL

## Performance

Cloudflare Pages automatically:
- ✅ Serves static assets from global CDN
- ✅ Enables compression (gzip, brotli)
- ✅ Caches static assets
- ✅ Provides HTTPS

## Current Build Status

✅ **Ready for deployment**
- Build command: `npm run build`
- Output directory: `dist`
- Static assets: Yes
- Client-side routing: Yes (React Router)

## Testing Production Build Locally

```bash
# Build for production
npm run build

# Preview production build
npm run preview

# Or serve with any static server
npx serve dist
```

## Deployment Checklist

Before deploying:
- [ ] Set `VITE_API_BASE_URL` to production API URL
- [ ] Test production build locally: `npm run build && npm run preview`
- [ ] Verify all routes work (client-side routing)
- [ ] Test authentication flow
- [ ] Verify API calls go to production URL
- [ ] Check browser console for errors
- [ ] Test on mobile devices

## Troubleshooting

### Routes not working (404 on refresh)
- Add `_redirects` file or configure SPA routing (see above)

### API calls failing
- Verify `VITE_API_BASE_URL` is set correctly
- Check CORS settings on backend
- Verify backend is accessible from production domain

### Build fails
- Check Node.js version (needs 18+)
- Verify all dependencies are in `package.json`
- Check build logs in Cloudflare dashboard

### Environment variables not working
- Remember: `VITE_*` variables are embedded at BUILD time
- Rebuild after changing environment variables
- Check Cloudflare Pages → Settings → Environment variables

