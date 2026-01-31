'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import { withTimeout, TIMEOUTS, LOADING_MESSAGES } from '@/lib/timeout'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { AlertCircle, LogIn } from 'lucide-react'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadingStartTime, setLoadingStartTime] = useState(null)
  const { signIn } = useAuth()
  const router = useRouter()

  // Handle long loading states
  useEffect(() => {
    let longLoadingTimer = null
    
    if (loading && loadingStartTime) {
      longLoadingTimer = setTimeout(() => {
        if (loading) {
          toast.warning('Sign in taking longer than expected...', {
            description: 'Please check your internet connection.',
          })
        }
      }, 8000)
    }

    return () => {
      if (longLoadingTimer) clearTimeout(longLoadingTimer)
    }
  }, [loading, loadingStartTime])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setLoadingStartTime(Date.now())
    setError('')

    try {
      const signInWithTimeout = async () => {
        return await signIn(email, password)
      }

      const { error } = await withTimeout(
        signInWithTimeout(),
        TIMEOUTS.MEDIUM,
        'Sign in timed out'
      )
      
      if (error) {
        setError(error.message)
        toast.error('Sign in failed', {
          description: error.message,
        })
      } else {
        toast.success('Welcome back!', {
          description: 'Redirecting to dashboard...',
        })
        setTimeout(() => {
          router.push('/dashboard')
        }, 1000)
      }
    } catch (err) {
      const isTimeout = err.message?.includes('timed out')
      
      if (isTimeout) {
        setError('Sign in timed out. Please try again.')
        toast.error('Connection timeout', {
          description: 'Please check your internet connection and try again.',
        })
      } else {
        setError(err.message || 'An unexpected error occurred')
        toast.error('Sign in failed', {
          description: err.message || 'Something went wrong. Please try again.',
        })
      }
    } finally {
      setLoading(false)
      setLoadingStartTime(null)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50 p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold">Welcome Back</CardTitle>
            <CardDescription>
              Sign in to continue your debates
            </CardDescription>
          </CardHeader>
          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-4">
              {error && (
                <motion.div
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="flex items-center gap-2 text-red-700 bg-red-50 p-3 rounded-md border border-red-200"
                >
                  <AlertCircle size={16} />
                  <span className="text-sm text-gray-900">{error}</span>
                </motion.div>
              )}
              
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={loading}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={loading}
                />
              </div>
            </CardContent>
            
            <CardFooter className="flex flex-col space-y-6 pt-6">
              <Button 
                type="submit" 
                className="w-full h-11" 
                size="lg"
                disabled={loading}
              >
                {loading ? (
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    className="w-4 h-4 border-2 border-white border-t-transparent rounded-full"
                  />
                ) : (
                  <>
                    <LogIn className="mr-2 h-4 w-4" />
                    Sign In
                  </>
                )}
              </Button>
              
              <p className="text-sm text-center text-gray-600">
                Don't have an account?{' '}
                <Link href="/auth/signup" className="text-blue-600 hover:underline">
                  Sign up
                </Link>
              </p>
            </CardFooter>
          </form>
        </Card>
      </motion.div>
    </div>
  )
}