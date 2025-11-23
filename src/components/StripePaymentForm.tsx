import { useState, useEffect, FormEvent } from 'react'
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

  // Log component initialization and Stripe availability
  useEffect(() => {
    console.log('[StripePaymentForm] Component mounted/updated:', {
      orderId,
      orderNumber,
      totalCents,
      currencyCode,
      customerName,
      customerEmail,
      paymentIntent: {
        id: paymentIntent?.id,
        clientSecret: paymentIntent?.clientSecret ? `${paymentIntent.clientSecret.substring(0, 20)}...` : 'missing',
      },
      stripeLoaded: !!stripe,
      elementsLoaded: !!elements,
      timestamp: new Date().toISOString(),
    })
  }, [orderId, orderNumber, totalCents, currencyCode, customerName, customerEmail, paymentIntent, stripe, elements])

  // Log when Stripe becomes available
  useEffect(() => {
    if (stripe) {
      console.log('[StripePaymentForm] ✅ Stripe instance available', {
        orderId,
        timestamp: new Date().toISOString(),
      })
    }
  }, [stripe, orderId])

  // Log when Elements becomes available
  useEffect(() => {
    if (elements) {
      console.log('[StripePaymentForm] ✅ Elements instance available', {
        orderId,
        timestamp: new Date().toISOString(),
      })
    }
  }, [elements, orderId])

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)

    console.log('[StripePaymentForm] Form submitted', {
      orderId,
      orderNumber,
      timestamp: new Date().toISOString(),
    })

    if (!stripe || !elements) {
      const errorMsg = 'Stripe is not loaded. Please refresh the page.'
      console.error('[StripePaymentForm] Stripe not initialized:', {
        stripe: !!stripe,
        elements: !!elements,
      })
      setError(errorMsg)
      return
    }

    setIsProcessing(true)

    try {
      console.log('[StripePaymentForm] Preparing to confirm payment with Stripe', {
        orderId,
        paymentIntentId: paymentIntent?.id,
        clientSecret: paymentIntent?.clientSecret ? `${paymentIntent.clientSecret.substring(0, 20)}...` : 'missing',
        amount: `${(totalCents / 100).toFixed(2)} ${currencyCode}`,
        customerName,
        customerEmail,
        timestamp: new Date().toISOString(),
      })

      // Confirm the payment with Stripe
      const confirmStartTime = Date.now()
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
      const confirmDuration = Date.now() - confirmStartTime

      // Type assertion for logging - Stripe PaymentIntent has more properties than our type definition
      const paymentIntentForLogging = result as any
      console.log('[StripePaymentForm] Stripe confirmPayment response received', {
        duration: `${confirmDuration}ms`,
        hasError: !!stripeError,
        hasResult: !!result,
        resultStatus: result?.status,
        resultId: result?.id,
        resultAmount: result?.amount,
        resultCurrency: result?.currency,
        resultPaymentMethod: result?.payment_method,
        resultCharges: paymentIntentForLogging?.charges?.data?.length,
        timestamp: new Date().toISOString(),
      })

      if (stripeError) {
        // Payment failed
        console.error('[StripePaymentForm] Stripe payment error:', {
          errorType: stripeError.type,
          errorCode: stripeError.code,
          errorMessage: stripeError.message,
          errorDeclineCode: stripeError.decline_code,
          errorParam: stripeError.param,
          paymentIntentId: stripeError.payment_intent?.id,
          paymentIntentStatus: stripeError.payment_intent?.status,
          fullError: stripeError,
        })
        
        const errorMessage = stripeError.message || 'Payment failed. Please try again.'
        setError(errorMessage)
        onPaymentError(errorMessage)
        setIsProcessing(false)
        return
      }

      if (result) {
        // Type assertion for logging - Stripe PaymentIntent has more properties than our type definition
        const paymentIntent = result as any
        console.log('[StripePaymentForm] Payment result details:', {
          id: result.id,
          status: result.status,
          amount: result.amount,
          currency: result.currency,
          amountReceived: paymentIntent.amount_received,
          amountCapturable: paymentIntent.amount_capturable,
          paymentMethod: result.payment_method,
          paymentMethodTypes: result.payment_method_types,
          charges: paymentIntent.charges?.data?.map((charge: any) => ({
            id: charge.id,
            status: charge.status,
            amount: charge.amount,
            paid: charge.paid,
            captured: charge.captured,
          })),
          metadata: paymentIntent.metadata,
          created: paymentIntent.created,
          timestamp: new Date().toISOString(),
        })

        if (result.status === 'succeeded') {
          console.log('[StripePaymentForm] ✅ Payment succeeded!', {
            paymentIntentId: result.id,
            orderId,
            amount: `${result.amount / 100} ${result.currency}`,
            timestamp: new Date().toISOString(),
          })

          // Optionally confirm with backend (webhook will also handle it)
          try {
            console.log('[StripePaymentForm] Attempting to confirm payment with backend', {
              orderId,
              paymentIntentId: result.id,
            })
            
            const backendConfirmStartTime = Date.now()
            const backendResponse = await ordersApi.confirmPayment(orderId, result.id)
            const backendConfirmDuration = Date.now() - backendConfirmStartTime
            
            console.log('[StripePaymentForm] ✅ Backend confirmation successful', {
              orderId,
              paymentIntentId: result.id,
              duration: `${backendConfirmDuration}ms`,
              response: backendResponse,
            })
          } catch (confirmError) {
            // Non-fatal - webhook will handle it
            console.warn('[StripePaymentForm] ⚠️ Backend confirmation failed (non-fatal - webhook will handle)', {
              orderId,
              paymentIntentId: result.id,
              error: confirmError,
              errorMessage: confirmError instanceof Error ? confirmError.message : String(confirmError),
              errorStack: confirmError instanceof Error ? confirmError.stack : undefined,
            })
          }

          console.log('[StripePaymentForm] Calling onPaymentSuccess callback')
          onPaymentSuccess()
        } else {
          console.warn('[StripePaymentForm] ⚠️ Payment status is not succeeded', {
            paymentIntentId: result.id,
            status: result.status,
            orderId,
          })
          setError(`Payment status is not succeeded. Status: ${result.status}`)
          onPaymentError(`Payment status is not succeeded. Status: ${result.status}`)
        }
      } else {
        console.error('[StripePaymentForm] ❌ No payment result returned from Stripe', {
          orderId,
          hasError: !!stripeError,
        })
        setError('Payment status is not succeeded. Please try again.')
        onPaymentError('Payment status is not succeeded.')
      }
    } catch (err) {
      console.error('[StripePaymentForm] ❌ Unexpected error during payment processing', {
        orderId,
        error: err,
        errorMessage: err instanceof Error ? err.message : String(err),
        errorStack: err instanceof Error ? err.stack : undefined,
        errorName: err instanceof Error ? err.name : undefined,
      })
      
      const errorMessage = err instanceof Error ? err.message : 'An unexpected error occurred'
      setError(errorMessage)
      onPaymentError(errorMessage)
    } finally {
      console.log('[StripePaymentForm] Payment processing completed', {
        orderId,
        isProcessing: false,
        timestamp: new Date().toISOString(),
      })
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

