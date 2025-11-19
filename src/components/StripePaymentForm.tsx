import { useState, FormEvent } from 'react'
import { PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js'
import { ordersApi } from '@/api/orders'
import type { PaymentIntent } from '@/types/api'

interface StripePaymentFormProps {
  orderId: string
  orderNumber: string
  totalCents: number
  currencyCode: string
  customerName: string
  customerEmail: string
  paymentIntent: PaymentIntent
  onPaymentSuccess: () => void
  onPaymentError: (error: string) => void
}

export default function StripePaymentForm({
  orderId,
  orderNumber,
  totalCents,
  currencyCode,
  customerName,
  customerEmail,
  paymentIntent,
  onPaymentSuccess,
  onPaymentError,
}: StripePaymentFormProps) {
  const stripe = useStripe()
  const elements = useElements()
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)

    if (!stripe || !elements) {
      setError('Stripe is not loaded. Please refresh the page.')
      return
    }

    setIsProcessing(true)

    try {
      // Confirm the payment with Stripe
      const { error: stripeError, paymentIntent: result } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          payment_method_data: {
            billing_details: {
              name: customerName,
              email: customerEmail,
            },
          },
        },
        redirect: 'if_required', // Don't redirect, handle in the same page
      })

      if (stripeError) {
        // Payment failed
        const errorMessage = stripeError.message || 'Payment failed. Please try again.'
        setError(errorMessage)
        onPaymentError(errorMessage)
        setIsProcessing(false)
        return
      }

      if (result && result.status === 'succeeded') {
        // Payment succeeded!
        // Optionally confirm with backend (webhook will also handle it)
        try {
          await ordersApi.confirmPayment(orderId, result.id)
        } catch (confirmError) {
          // Non-fatal - webhook will handle it
          console.warn('Failed to confirm payment, webhook will update:', confirmError)
        }

        onPaymentSuccess()
      } else {
        setError('Payment status is not succeeded. Please try again.')
        onPaymentError('Payment status is not succeeded.')
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unexpected error occurred'
      setError(errorMessage)
      onPaymentError(errorMessage)
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="bg-white p-4 rounded-lg border border-gray-200">
        <PaymentElement
          options={{
            layout: 'tabs',
          }}
        />
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded text-sm">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={!stripe || !elements || isProcessing}
        className="w-full px-4 py-3 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:bg-gray-400 disabled:cursor-not-allowed font-medium"
      >
        {isProcessing
          ? 'Processing Payment...'
          : `Pay ${(totalCents / 100).toFixed(2)} ${currencyCode}`}
      </button>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-700">
        <p className="font-medium mb-1">Test Mode - Use Stripe Test Cards:</p>
        <ul className="list-disc list-inside space-y-1 text-xs">
          <li><strong>Success:</strong> 4242 4242 4242 4242</li>
          <li><strong>Decline:</strong> 4000 0000 0000 0002</li>
          <li><strong>3D Secure:</strong> 4000 0025 0000 3155</li>
          <li>Use any future expiry date, any CVC, any ZIP</li>
        </ul>
      </div>
    </form>
  )
}

