#!/bin/bash

# Test script to verify backend is accessible
# Usage: ./scripts/test-backend.sh

BACKEND_URL="${VITE_API_BASE_URL:-http://localhost:8787}"

echo "Testing backend connection at: $BACKEND_URL"
echo ""

# Test health endpoint
echo "1. Testing health endpoint..."
HEALTH_RESPONSE=$(curl -s -w "\nHTTP_STATUS:%{http_code}" "$BACKEND_URL/api/health")
HTTP_STATUS=$(echo "$HEALTH_RESPONSE" | grep "HTTP_STATUS" | cut -d: -f2)
BODY=$(echo "$HEALTH_RESPONSE" | sed '/HTTP_STATUS/d')

if [ "$HTTP_STATUS" = "200" ]; then
  echo "✅ Health check passed"
  echo "Response: $BODY"
else
  echo "❌ Health check failed (HTTP $HTTP_STATUS)"
  echo "Response: $BODY"
  exit 1
fi

echo ""
echo "2. Testing root endpoint..."
ROOT_RESPONSE=$(curl -s -w "\nHTTP_STATUS:%{http_code}" "$BACKEND_URL/")
ROOT_STATUS=$(echo "$ROOT_RESPONSE" | grep "HTTP_STATUS" | cut -d: -f2)

if [ "$ROOT_STATUS" = "200" ]; then
  echo "✅ Root endpoint accessible"
else
  echo "❌ Root endpoint failed (HTTP $ROOT_STATUS)"
fi

echo ""
echo "Backend is ready for testing!"

