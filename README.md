# Shop Admin Frontend

A modern, multi-tenant admin panel for managing e-commerce sites built with React, TypeScript, and Vite.

## Tech Stack

- **Framework**: React 18 + TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **State Management**: 
  - TanStack Query (React Query) for server state
  - Zustand for client state
- **Routing**: React Router v6
- **Form Handling**: React Hook Form + Zod
- **UI Components**: shadcn/ui (Radix UI primitives)

## Prerequisites

- Node.js 18+ and npm
- Backend API running at `http://localhost:8787` (see [shop-edge](../shop-edge) repository)

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Create `.env.development` (or `.env.local`):
```env
VITE_API_BASE_URL=http://localhost:8787
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_your_stripe_publishable_key_here
```

For production, create `.env.production`:
```env
VITE_API_BASE_URL=https://your-workers-url.workers.dev
VITE_STRIPE_PUBLISHABLE_KEY=pk_live_your_stripe_publishable_key_here
```

**Getting Your Stripe Publishable Key:**
1. Go to [Stripe Dashboard](https://dashboard.stripe.com/test/apikeys)
2. Copy the **Publishable key** (starts with `pk_test_` for test mode)
3. Add it to your `.env` file as `VITE_STRIPE_PUBLISHABLE_KEY`

### 3. Start Development Server

```bash
npm run dev
```

The application will be available at `http://localhost:3000`

### 4. Build for Production

```bash
npm run build
```

The production build will be in the `dist/` directory.

### 5. Preview Production Build

```bash
npm run preview
```

## Project Structure

```
src/
├── api/              # API client and endpoint definitions
│   ├── client.ts    # Centralized API client with auth interceptors
│   └── auth.ts      # Authentication endpoints
├── components/       # Reusable UI components
├── features/         # Feature-based modules
│   └── auth/        # Authentication feature
├── lib/             # Utilities and helpers
│   ├── config.ts    # App configuration
│   └── utils.ts     # General utilities
├── stores/          # Zustand stores
│   ├── auth.ts      # Auth state management
│   └── site-context.ts  # Site context state
├── types/           # TypeScript type definitions
│   └── api.ts       # API response types
├── App.tsx          # Main app component
└── main.tsx         # Entry point
```

## Features

### ✅ Implemented

- [x] Project setup and configuration
- [x] API client with automatic token refresh
- [x] Authentication (Login/Register)
- [x] Protected routes
- [x] Token management with localStorage persistence
- [x] Error handling

### 🚧 In Progress

- [ ] Dashboard with site list
- [ ] Site Management (CRUD)
- [ ] Site Settings
- [ ] Category Management
- [ ] Product Management
- [ ] Image Management

## Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

### Testing

See [TESTING_GUIDE.md](./TESTING_GUIDE.md) for detailed testing instructions.

## Backend Integration

This frontend connects to the backend API located at:
- **Development**: `http://localhost:8787`
- **Production**: Set via `VITE_API_BASE_URL` environment variable

### API Endpoints Used

- `POST /api/auth/login` - User login
- `POST /api/tenants/register` - Register new tenant
- `POST /api/auth/refresh` - Refresh access token
- `GET /api/auth/me` - Get current user profile
- `GET /api/sites` - List sites (coming soon)
- And more...

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `VITE_API_BASE_URL` | Backend API base URL | `http://localhost:8787` |
| `VITE_STRIPE_PUBLISHABLE_KEY` | Stripe publishable key for payment processing | (required for payments) |

## Authentication Flow

1. User registers or logs in
2. Backend returns `accessToken` and `refreshToken`
3. Tokens stored in localStorage via Zustand
4. Access token expires in 15 minutes
5. Refresh token expires in 7 days
6. API client automatically refreshes token on 401 errors
7. User logged out if refresh fails

## Contributing

1. Create a feature branch
2. Make your changes
3. Test thoroughly
4. Submit a pull request

## License

MIT
