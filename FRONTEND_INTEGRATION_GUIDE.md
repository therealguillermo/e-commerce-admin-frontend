# Frontend Integration Guide

Complete guide for integrating the Shop Edge API with your frontend admin UI.

## 📋 Recent Changes & Updates

### Order & Payment System (Latest)
- ✅ **Order Creation**: Server-side price calculation (security-first approach)
- ✅ **Stripe Integration**: Payment processing via Stripe PaymentIntents
- ✅ **Order Management**: Full CRUD operations for orders
- ✅ **Inventory Tracking**: Automatic inventory updates on order creation/cancellation
- ✅ **Product Simplification**: Removed product variants, prices now directly on products

### Product Changes
- ✅ Products now have `priceAmountCents`, `currencyCode`, and `sku` fields directly
- ✅ Inventory references products directly (not variants)
- ✅ Simplified product model for easier management

---

## 🔐 Authentication

All API requests (except public endpoints) require JWT authentication.

### Getting an Access Token

```typescript
// 1. Register (first time only)
const registerResponse = await fetch('http://localhost:8787/api/tenants/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    tenantName: 'My Company',
    email: 'admin@company.com',
    password: 'SecurePass123!'
  })
});
const { accessToken } = await registerResponse.json();

// 2. Login (subsequent requests)
const loginResponse = await fetch('http://localhost:8787/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'admin@company.com',
    password: 'SecurePass123!'
  })
});
const { accessToken, refreshToken } = await loginResponse.json();
```

### Using the Token

```typescript
const response = await fetch('http://localhost:8787/api/orders', {
  headers: {
    'Authorization': `Bearer ${accessToken}`,
    'Content-Type': 'application/json'
  }
});
```

### Token Refresh

```typescript
const refreshResponse = await fetch('http://localhost:8787/api/auth/refresh', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ refreshToken })
});
const { accessToken: newAccessToken } = await refreshResponse.json();
```

---

## 🛒 Orders API Endpoints

### 1. Create Order

**Endpoint**: `POST /api/orders`

**Authentication**: Required (Bearer token)

**Request Body**:
```typescript
interface CreateOrderRequest {
  siteId: string;                    // Required: Site UUID
  customerEmail: string;              // Required: Customer email
  customerName: string;               // Required: Customer full name
  shippingAddress: {                  // Required: Full address object
    street: string;
    city: string;
    state: string;
    zip: string;
    country: string;
  };
  billingAddress: {                   // Required: Full address object
    street: string;
    city: string;
    state: string;
    zip: string;
    country: string;
  };
  items: Array<{                      // Required: Array of order items
    productId: string;                // Product UUID
    quantity: number;                 // Quantity (must be > 0)
  }>;
  taxCents?: number;                  // Optional: Tax in cents (default: 0)
  shippingCents?: number;             // Optional: Shipping in cents (default: 0)
  discountCents?: number;             // Optional: Discount in cents (default: 0)
  currencyCode?: string;              // Optional: Currency code (default: "USD")
  notes?: string;                     // Optional: Order notes
}

// ⚠️ IMPORTANT: DO NOT send prices in the request!
// The backend calculates all prices server-side from the database
```

**Response** (201 Created):
```typescript
interface CreateOrderResponse {
  order: {
    id: string;
    tenantId: string;
    siteId: string;
    userId: string | null;
    orderNumber: string;              // Format: "ORD-2025-0001"
    status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'refunded';
    paymentStatus: 'pending' | 'succeeded' | 'failed' | 'refunded' | 'unpaid';
    currencyCode: string;
    subtotalCents: number;            // Calculated server-side
    taxCents: number;
    shippingCents: number;
    discountCents: number;
    totalCents: number;               // Calculated server-side
    customerEmail: string;
    customerName: string;
    shippingAddress: Address;
    billingAddress: Address;
    notes: string | null;
    stripePaymentIntentId: string | null;
    createdAt: number;                // Unix timestamp
    updatedAt: number;
    cancelledAt: number | null;
  };
  paymentIntent?: {                   // Only if Stripe is configured
    id: string;                       // PaymentIntent ID
    clientSecret: string;             // Use this for Stripe Elements
  };
}
```

**Example Request**:
```typescript
const createOrder = async (accessToken: string, orderData: CreateOrderRequest) => {
  const response = await fetch('http://localhost:8787/api/orders', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      siteId: 'site-uuid',
      customerEmail: 'customer@example.com',
      customerName: 'John Doe',
      shippingAddress: {
        street: '123 Main St',
        city: 'New York',
        state: 'NY',
        zip: '10001',
        country: 'US'
      },
      billingAddress: {
        street: '123 Main St',
        city: 'New York',
        state: 'NY',
        zip: '10001',
        country: 'US'
      },
      items: [
        { productId: 'product-uuid-1', quantity: 2 },
        { productId: 'product-uuid-2', quantity: 1 }
      ],
      taxCents: 980,
      shippingCents: 500,
      discountCents: 0
    })
  });
  
  return await response.json();
};
```

**Error Responses**:
- `400 Bad Request`: Validation errors, insufficient inventory, product not found
- `401 Unauthorized`: Invalid or missing token
- `403 Forbidden`: User doesn't belong to the site's tenant
- `404 Not Found`: Site not found

---

### 2. Get Single Order

**Endpoint**: `GET /api/orders/{id}`

**Authentication**: Required

**Response** (200 OK):
```typescript
interface GetOrderResponse {
  order: {
    id: string;
    orderNumber: string;
    status: string;
    paymentStatus: string;
    totalCents: number;
    customerEmail: string;
    customerName: string;
    stripePaymentIntentId: string | null;
    createdAt: number;
    updatedAt: number;
    // ... other order fields
  };
  items: Array<{
    id: string;
    productId: string;
    productTitle: string;
    quantity: number;
    unitPriceCents: number;           // Locked price from order time
    totalPriceCents: number;
  }>;
}
```

**Example**:
```typescript
const getOrder = async (accessToken: string, orderId: string) => {
  const response = await fetch(`http://localhost:8787/api/orders/${orderId}`, {
    headers: {
      'Authorization': `Bearer ${accessToken}`
    }
  });
  return await response.json();
};
```

---

### 3. List Orders

**Endpoint**: `GET /api/orders?siteId={siteId}&status={status}&limit={limit}&offset={offset}`

**Authentication**: Required

**Query Parameters**:
- `siteId` (optional): Filter by site UUID
- `status` (optional): Filter by order status
- `limit` (optional): Number of orders (default: 50, max: 100)
- `offset` (optional): Pagination offset (default: 0)

**Response** (200 OK):
```typescript
interface ListOrdersResponse {
  orders: Array<{
    id: string;
    orderNumber: string;
    status: string;
    paymentStatus: string;
    totalCents: number;
    customerEmail: string;
    createdAt: number;
    // ... other order fields
  }>;
  total: number;                      // Total count (for pagination)
}
```

**Example**:
```typescript
const listOrders = async (
  accessToken: string,
  siteId?: string,
  status?: string,
  limit = 50,
  offset = 0
) => {
  const params = new URLSearchParams({
    limit: limit.toString(),
    offset: offset.toString()
  });
  if (siteId) params.append('siteId', siteId);
  if (status) params.append('status', status);
  
  const response = await fetch(`http://localhost:8787/api/orders?${params}`, {
    headers: {
      'Authorization': `Bearer ${accessToken}`
    }
  });
  return await response.json();
};
```

---

### 4. Update Order Status

**Endpoint**: `PUT /api/orders/{id}/status`

**Authentication**: Required
**Authorization**: Admin or Owner role only

**Request Body**:
```typescript
interface UpdateOrderStatusRequest {
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'refunded';
}
```

**Response** (200 OK):
```typescript
interface UpdateOrderStatusResponse {
  order: {
    id: string;
    status: string;
    updatedAt: number;
  };
}
```

**Example**:
```typescript
const updateOrderStatus = async (
  accessToken: string,
  orderId: string,
  status: string
) => {
  const response = await fetch(`http://localhost:8787/api/orders/${orderId}/status`, {
    method: 'PUT',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ status })
  });
  return await response.json();
};
```

---

### 5. Cancel Order

**Endpoint**: `POST /api/orders/{id}/cancel`

**Authentication**: Required
**Authorization**: Admin or Owner role only

**Response** (200 OK):
```typescript
interface CancelOrderResponse {
  order: {
    id: string;
    status: 'cancelled';
    cancelledAt: number;
  };
  message: string;
}
```

**Note**: Cancelling an order will:
- Restore inventory for all items
- Initiate Stripe refund if payment was successful
- Set `cancelledAt` timestamp

**Example**:
```typescript
const cancelOrder = async (accessToken: string, orderId: string) => {
  const response = await fetch(`http://localhost:8787/api/orders/${orderId}/cancel`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`
    }
  });
  return await response.json();
};
```

---

## 💳 Payments API Endpoints

### 1. Confirm Payment

**Endpoint**: `POST /api/orders/{id}/payments/confirm`

**Authentication**: Required

**Request Body**:
```typescript
interface ConfirmPaymentRequest {
  paymentIntentId: string;            // Stripe PaymentIntent ID
}
```

**Response** (200 OK):
```typescript
interface ConfirmPaymentResponse {
  order: {
    id: string;
    paymentStatus: 'succeeded';
    stripePaymentIntentId: string;
  };
  message: string;
}
```

**Example**:
```typescript
const confirmPayment = async (
  accessToken: string,
  orderId: string,
  paymentIntentId: string
) => {
  const response = await fetch(`http://localhost:8787/api/orders/${orderId}/payments/confirm`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ paymentIntentId })
  });
  return await response.json();
};
```

---

## 📦 Products API Endpoints (for Order Testing)

### 1. Get Products (for selecting items in order)

**Endpoint**: `GET /api/products?tenantId={tenantId}&siteId={siteId}&limit={limit}&offset={offset}`

**Authentication**: Not required (Public endpoint)

**Query Parameters**:
- `tenantId` (required): Tenant UUID
- `siteId` (optional): Filter by site
- `limit` (optional): Default 50, max 100
- `offset` (optional): Default 0

**Response**:
```typescript
interface ProductsResponse {
  products: Array<{
    id: string;
    title: string;
    priceAmountCents: number;         // Price in cents
    currencyCode: string;
    sku: string;
    status: 'draft' | 'active' | 'archived';
    // ... other product fields
  }>;
}
```

---

### 2. Create Product (for testing)

**Endpoint**: `POST /api/products`

**Authentication**: Required (Owner role only)

**Request Body**:
```typescript
interface CreateProductRequest {
  siteId: string;
  slug: string;
  title: string;
  description?: string;
  status?: 'draft' | 'active' | 'archived';
  categoryId?: string;                // Optional: defaults to "Main"
  priceAmountCents: number;           // Required: Price in cents
  currencyCode: string;               // Required: e.g., "USD"
  sku: string;                        // Required: Stock Keeping Unit
  initialQuantity?: number;           // Optional: Initial inventory (default: 0)
}
```

---

## 🏪 Sites API Endpoints

### 1. List Sites (for selecting site when creating order)

**Endpoint**: `GET /api/sites`

**Authentication**: Required

**Response**:
```typescript
interface SitesResponse {
  sites: Array<{
    id: string;
    tenantId: string;
    slug: string;
    title: string;
    url?: string;
    createdAt: number;
  }>;
}
```

---

## 🎯 Complete Test Order Flow Example

```typescript
// Complete example: Create and test an order

async function testOrderFlow() {
  // 1. Authenticate
  const { accessToken } = await login('admin@company.com', 'password');
  
  // 2. Get sites (to select one for the order)
  const { sites } = await fetch('http://localhost:8787/api/sites', {
    headers: { 'Authorization': `Bearer ${accessToken}` }
  }).then(r => r.json());
  const siteId = sites[0].id;
  
  // 3. Get products (to select items for order)
  const { products } = await fetch(
    `http://localhost:8787/api/products?tenantId=${tenantId}&siteId=${siteId}`,
    {
      headers: { 'Authorization': `Bearer ${accessToken}` }
    }
  ).then(r => r.json());
  
  // 4. Create order
  const orderResponse = await fetch('http://localhost:8787/api/orders', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      siteId,
      customerEmail: 'test@example.com',
      customerName: 'Test Customer',
      shippingAddress: {
        street: '123 Test St',
        city: 'Test City',
        state: 'CA',
        zip: '90210',
        country: 'US'
      },
      billingAddress: {
        street: '123 Test St',
        city: 'Test City',
        state: 'CA',
        zip: '90210',
        country: 'US'
      },
      items: [
        { productId: products[0].id, quantity: 2 },
        { productId: products[1].id, quantity: 1 }
      ],
      taxCents: 980,
      shippingCents: 500,
      discountCents: 0
    })
  });
  
  const { order, paymentIntent } = await orderResponse.json();
  
  console.log('Order created:', order.orderNumber);
  console.log('Total:', order.totalCents / 100);
  
  if (paymentIntent) {
    console.log('PaymentIntent created:', paymentIntent.id);
    console.log('Client Secret:', paymentIntent.clientSecret);
    // Use clientSecret with Stripe Elements on frontend
  }
  
  // 5. Get order details
  const orderDetails = await fetch(
    `http://localhost:8787/api/orders/${order.id}`,
    {
      headers: { 'Authorization': `Bearer ${accessToken}` }
    }
  ).then(r => r.json());
  
  console.log('Order items:', orderDetails.items);
  
  // 6. Update order status (admin/owner only)
  await fetch(`http://localhost:8787/api/orders/${order.id}/status`, {
    method: 'PUT',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ status: 'processing' })
  });
}
```

---

## 🔒 Security Notes

### ⚠️ Critical: Server-Side Price Calculation

**DO NOT send prices from the frontend!**

❌ **WRONG**:
```typescript
{
  items: [
    { productId: '...', quantity: 2, unitPriceCents: 2999 }  // ❌ Don't send price!
  ],
  subtotalCents: 5998,  // ❌ Don't send subtotal!
  totalCents: 7478      // ❌ Don't send total!
}
```

✅ **CORRECT**:
```typescript
{
  items: [
    { productId: '...', quantity: 2 }  // ✅ Only productId and quantity
  ],
  taxCents: 980,        // ✅ Tax/shipping/discount are OK (they're not product prices)
  shippingCents: 500
}
```

The backend:
1. Fetches actual product prices from the database
2. Calculates subtotal from fetched prices
3. Calculates total (subtotal + tax + shipping - discount)
4. Locks prices in `order_items` table

This prevents price manipulation attacks.

---

## 📊 Order Status Flow

```
pending → processing → shipped → delivered
   ↓
cancelled (restores inventory)
   ↓
refunded (if payment succeeded, initiates Stripe refund)
```

## 💳 Payment Status Flow

```
unpaid → pending (when PaymentIntent created) → succeeded (when payment confirmed)
   ↓
failed (if payment fails)
   ↓
refunded (if refunded)
```

---

## 🧪 Testing Checklist

When building your admin UI test section, make sure you can:

- [ ] Create an order with multiple products
- [ ] Verify prices are calculated correctly (check response)
- [ ] View order details with items
- [ ] List orders with filtering (by site, status)
- [ ] Update order status (admin/owner only)
- [ ] Cancel order and verify inventory restored
- [ ] Test with Stripe PaymentIntent creation (if Stripe configured)
- [ ] Handle errors gracefully (insufficient inventory, invalid products, etc.)

---

## 📝 Common Error Responses

All errors follow this format:

```typescript
interface ErrorResponse {
  error: string;
  code?: string;                      // Error code (e.g., "VALIDATION_ERROR")
  details?: any;                      // Additional error details
}
```

**Common Error Codes**:
- `VALIDATION_ERROR`: Request validation failed
- `INSUFFICIENT_INVENTORY`: Not enough stock for items
- `PRODUCT_NOT_FOUND`: Product doesn't exist
- `PRODUCT_NOT_ACTIVE`: Product exists but is not active
- `SITE_NOT_FOUND`: Site doesn't exist
- `UNAUTHORIZED`: Missing or invalid authentication token
- `FORBIDDEN`: User doesn't have permission (wrong role or tenant)

---

## 🔗 Base URL

- **Local Development**: `http://localhost:8787`
- **Production**: (Your deployed Cloudflare Workers URL)

---

## 📚 Additional Resources

- **Full API Documentation**: See `API_DOCUMENTATION.md`
- **Order System Details**: See `ORDER_PAYMENT_SYSTEM.md`
- **Secrets Management**: See `SECRETS_SETUP.md`

