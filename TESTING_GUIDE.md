# Testing Guide

This guide will help you test the admin panel implementation step by step.

## Prerequisites

1. **Backend API must be running** at `http://localhost:8787`
2. **Frontend dev server** should be running at `http://localhost:3000`

## Quick Start

### 1. Start the Backend

```bash
cd /Users/mikebugden/ProgrammingProjects/e-commerce/shop-edge
npm run dev
# or
./scripts/start.sh dev
```

Verify backend is running:
```bash
curl http://localhost:8787/api/health
# Should return: {"status":"ok","timestamp":"..."}
```

### 2. Start the Frontend

```bash
cd /Users/mikebugden/ProgrammingProjects/e-commerce/shop-admin-frontend
npm run dev
```

The frontend should be available at `http://localhost:3000`

### 3. Open in Browser

Navigate to: `http://localhost:3000`

You should see the login page.

---

## Testing Scenarios

### Test 1: Backend Connection

**Objective**: Verify frontend can connect to backend

**Steps**:
1. Open browser DevTools (F12)
2. Go to Network tab
3. Try to login (even with wrong credentials)
4. Check if request is made to `http://localhost:8787/api/auth/login`

**Expected**: 
- Network request appears in DevTools
- Request URL is `http://localhost:8787/api/auth/login`
- Request includes JSON body with email/password

**If Failed**:
- Check backend is running
- Check `.env.development` has correct `VITE_API_BASE_URL`
- Check browser console for CORS errors

---

### Test 2: User Registration

**Objective**: Create a new tenant and user account

**Steps**:
1. On login page, click "Don't have an account? Create one"
2. Fill in the form:
   - **Company Name**: `Test Company`
   - **Email**: `test@example.com`
   - **Password**: `TestPass123!` (must meet requirements)
3. Click "Create Account"

**Expected**:
- Loading state shows on button
- Redirects to `/dashboard` on success
- Dashboard shows welcome message
- User info stored in localStorage (check DevTools > Application > Local Storage)

**Password Requirements**:
- Minimum 8 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one number
- At least one special character (@$!%*?&)

**If Failed**:
- Check error message displayed
- Check browser console for errors
- Check backend logs for validation errors
- Verify password meets requirements

---

### Test 3: User Login

**Objective**: Login with existing credentials

**Steps**:
1. If logged in, log out first (clear localStorage or refresh)
2. Go to login page
3. Enter email and password from Test 2
4. Click "Sign in"

**Expected**:
- Loading state shows
- Redirects to `/dashboard` on success
- User remains logged in after page refresh

**If Failed**:
- Check error message (invalid credentials, etc.)
- Verify email/password are correct
- Check backend is running

---

### Test 4: Protected Routes

**Objective**: Verify protected routes work correctly

**Steps**:
1. Make sure you're logged in
2. Navigate to `http://localhost:3000/dashboard`
3. Open DevTools > Application > Local Storage
4. Delete the `auth-storage` key
5. Refresh the page

**Expected**:
- Redirects to `/login` page
- Cannot access dashboard without authentication

**Test Unauthorized Access**:
1. Open a new incognito/private window
2. Navigate directly to `http://localhost:3000/dashboard`

**Expected**:
- Redirects to `/login`

---

### Test 5: Token Refresh

**Objective**: Verify automatic token refresh works

**Steps**:
1. Login successfully
2. Open DevTools > Application > Local Storage
3. Find `auth-storage` and note the token
4. Make a request that would trigger refresh (or wait for token to expire)
5. Check if new token is stored

**Note**: Access tokens expire in 15 minutes. For testing, you can:
- Wait 15 minutes (not practical)
- Manually expire the token (modify localStorage)
- Mock the refresh endpoint response

**Expected**:
- Token automatically refreshed on 401 response
- User remains logged in
- No redirect to login page

---

### Test 6: API Client Error Handling

**Objective**: Verify error messages are displayed correctly

**Steps**:
1. Try to login with wrong password
2. Try to register with already existing email
3. Try to register with invalid password format

**Expected**:
- Error message displayed in red box above form
- Error message is user-friendly
- Form doesn't submit on error

**Error Scenarios to Test**:
- `401 Unauthorized` - Invalid credentials
- `409 Conflict` - Email already exists
- `429 Too Many Requests` - Rate limiting
- Network error - Backend not running

---

### Test 7: State Management

**Objective**: Verify Zustand store persists correctly

**Steps**:
1. Login successfully
2. Open DevTools > Application > Local Storage
3. Check `auth-storage` key exists
4. Refresh the page
5. Check if user is still logged in

**Expected**:
- `auth-storage` contains user, tenant, tokens
- User remains logged in after refresh
- Dashboard shows correctly

---

## Browser DevTools Testing

### Check Network Requests

1. Open DevTools (F12)
2. Go to Network tab
3. Filter by "Fetch/XHR"
4. Perform actions (login, etc.)
5. Check requests:
   - Request URL
   - Request Headers (should include `Authorization: Bearer ...` for authenticated requests)
   - Request Payload
   - Response Status
   - Response Body

### Check Console Logs

1. Open DevTools (F12)
2. Go to Console tab
3. Look for:
   - Errors (red)
   - Warnings (yellow)
   - Network errors
   - API errors

### Check Local Storage

1. Open DevTools (F12)
2. Go to Application tab (Chrome) or Storage tab (Firefox)
3. Expand Local Storage
4. Check `auth-storage` key
5. Verify it contains:
   - `state.user`
   - `state.tenant`
   - `state.accessToken`
   - `state.refreshToken`
   - `state.isAuthenticated`

---

## Common Issues & Solutions

### Issue: "Cannot connect to backend"

**Symptoms**: 
- Network errors in console
- CORS errors
- "Network error occurred" message

**Solutions**:
1. Verify backend is running: `curl http://localhost:8787/api/health`
2. Check `.env.development` has `VITE_API_BASE_URL=http://localhost:8787`
3. Restart frontend dev server after changing .env
4. Check backend CORS settings

### Issue: "401 Unauthorized" on all requests

**Symptoms**:
- All authenticated requests fail
- Redirects to login

**Solutions**:
1. Check token is stored in localStorage
2. Verify token format is correct
3. Check backend accepts the token format
4. Try logging out and logging back in

### Issue: "Session expired" error

**Symptoms**:
- Token refresh fails
- User logged out unexpectedly

**Solutions**:
1. Check refresh token is valid
2. Verify token refresh endpoint works: 
   ```bash
   curl -X POST http://localhost:8787/api/auth/refresh \
     -H "Content-Type: application/json" \
     -d '{"refreshToken":"YOUR_REFRESH_TOKEN"}'
   ```
3. Check backend token expiration settings

### Issue: Form validation errors

**Symptoms**:
- Cannot submit form
- No error message shown

**Solutions**:
1. Check password meets requirements
2. Verify email format is valid
3. Check browser console for validation errors
4. Test with backend validation (may be different from frontend)

---

## Manual API Testing

You can also test the API directly using curl:

### Test Login

```bash
curl -X POST http://localhost:8787/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "TestPass123!"
  }'
```

### Test Register

```bash
curl -X POST http://localhost:8787/api/tenants/register \
  -H "Content-Type: application/json" \
  -d '{
    "tenantName": "Test Company",
    "email": "test@example.com",
    "password": "TestPass123!"
  }'
```

### Test Get Me (requires auth token)

```bash
curl http://localhost:8787/api/auth/me \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

Replace `YOUR_ACCESS_TOKEN` with token from login response.

---

## Next Steps After Testing

Once authentication is working:

1. ✅ Test Dashboard loads correctly
2. ✅ Test Site Management features
3. ✅ Test Category Management
4. ✅ Test Product Management
5. ✅ Test Image Management

---

## Debugging Tips

1. **Enable verbose logging**: Add `console.log` statements in API client
2. **Check network tab**: See actual request/response
3. **Check localStorage**: Verify state is persisted
4. **Check React DevTools**: Inspect component state
5. **Check backend logs**: See what backend receives

---

## Test Checklist

- [ ] Backend is running and accessible
- [ ] Frontend connects to backend
- [ ] User registration works
- [ ] User login works
- [ ] Protected routes redirect to login when not authenticated
- [ ] User stays logged in after page refresh
- [ ] Error messages display correctly
- [ ] Token refresh works (if tested)
- [ ] Logout works (if implemented)

---

## Need Help?

If you encounter issues:

1. Check browser console for errors
2. Check network tab for failed requests
3. Check backend logs
4. Verify environment variables
5. Try clearing localStorage and cookies
6. Restart both frontend and backend servers

