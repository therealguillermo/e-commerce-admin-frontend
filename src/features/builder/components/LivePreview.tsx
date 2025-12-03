import { useState, useEffect, useRef } from 'react'
import { builderApi, type SiteConfig } from '@/api/builder'
import { useAuthStore } from '@/stores/auth'

interface LivePreviewProps {
  siteId: string
  tenantId: string // Will be used when full site rendering is implemented
}

interface SSEEvent {
  type: 'initial' | 'config-updated' | 'ping'
  config?: SiteConfig
  timestamp: number
}

export default function LivePreview({ siteId }: LivePreviewProps) {
  const { accessToken } = useAuthStore()
  const [config, setConfig] = useState<SiteConfig | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const eventSourceRef = useRef<EventSource | null>(null)
  const reconnectTimeoutRef = useRef<number | null>(null)

  useEffect(() => {
    // Initial load
    async function loadConfig() {
      try {
        const response = await builderApi.getConfig(siteId)
        setConfig(response.config)
        setError(null)
      } catch (err) {
        console.error('Error loading config:', err)
        setError(err instanceof Error ? err.message : 'Failed to load configuration')
      } finally {
        setLoading(false)
      }
    }

    loadConfig()

    // Connect to SSE
    function connectSSE() {
      if (!accessToken) return

      // Close existing connection
      if (eventSourceRef.current) {
        eventSourceRef.current.close()
      }

      const url = builderApi.getPreviewUrl(siteId, accessToken)
      const eventSource = new EventSource(url)

      eventSource.onmessage = (event) => {
        try {
          const data: SSEEvent = JSON.parse(event.data)

          if (data.type === 'initial' || data.type === 'config-updated') {
            if (data.config) {
              setConfig(data.config)
              setError(null)
            }
          }
          // ping events are ignored (keep-alive)
        } catch (err) {
          console.error('Error parsing SSE message:', err)
        }
      }

      eventSource.onerror = () => {
        console.error('SSE connection error')
        eventSource.close()

        // Reconnect after 3 seconds
        reconnectTimeoutRef.current = setTimeout(() => {
          connectSSE()
        }, 3000)
      }

      eventSourceRef.current = eventSource
    }

    connectSSE()

    // Cleanup
    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current)
      }
      if (eventSourceRef.current) {
        eventSourceRef.current.close()
      }
    }
  }, [siteId, accessToken])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full bg-gray-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading preview...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-full bg-gray-100">
        <div className="text-center max-w-md">
          <p className="text-red-600 mb-2">Error loading preview</p>
          <p className="text-sm text-gray-500">{error}</p>
        </div>
      </div>
    )
  }

  if (!config) {
    return (
      <div className="flex items-center justify-center h-full bg-gray-100">
        <div className="text-center">
          <p className="text-gray-600">No configuration found</p>
        </div>
      </div>
    )
  }

  // For now, render a simple preview placeholder
  // In a full implementation, you would render the actual SiteConfig structure
  return (
    <div className="h-full bg-white overflow-auto">
      <div className="max-w-7xl mx-auto p-8">
        <div className="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded-md">
          <p className="text-sm text-yellow-800">
            <strong>Preview Mode:</strong> Full site rendering is coming soon. The configuration is being updated in real-time.
          </p>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h2 className="text-xl font-bold mb-4">Site Configuration</h2>
          <div className="space-y-2 text-sm">
            <p><strong>Version:</strong> {config.version}</p>
            <p><strong>Theme:</strong> {config.theme || 'default'}</p>
            {config.colors && (
              <div>
                <strong>Colors:</strong>
                <pre className="mt-1 p-2 bg-gray-50 rounded text-xs overflow-auto">
                  {JSON.stringify(config.colors, null, 2)}
                </pre>
              </div>
            )}
            {config.pages && (
              <p><strong>Pages:</strong> {config.pages.length} page(s)</p>
            )}
          </div>

          <details className="mt-4">
            <summary className="cursor-pointer text-sm font-medium text-gray-700 hover:text-gray-900">
              View Full Configuration (JSON)
            </summary>
            <pre className="mt-2 p-4 bg-gray-50 rounded text-xs overflow-auto max-h-96">
              {JSON.stringify(config, null, 2)}
            </pre>
          </details>
        </div>
      </div>
    </div>
  )
}

