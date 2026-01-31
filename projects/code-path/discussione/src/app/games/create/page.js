'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'
import { withTimeout, TIMEOUTS, LOADING_MESSAGES } from '@/lib/timeout'
import { ProgressiveLoading } from '@/components/EnhancedLoading'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { AlertCircle, Dice6, Plus, ArrowLeft } from 'lucide-react'
import Link from 'next/link'

const PRESET_TOPICS = [
  "Pineapple on pizza is acceptable",
  "Cats are better pets than dogs",
  "Morning people are more productive than night owls",
  "Books are better than movies",
  "Winter is the best season",
  "Social media has done more harm than good",
  "Coffee is better than tea",
  "Marvel is better than DC",
  "Online shopping is better than in-store shopping",
  "Video games are a waste of time",
  "Remote work is better than office work",
  "Chocolate is better than vanilla",
  "Android is better than iPhone",
  "Breakfast is the most important meal of the day",
  "Money can buy happiness"
]

export default function CreateGamePage() {
  const [topic, setTopic] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadingMessage, setLoadingMessage] = useState('')
  const [showLongLoadingMessage, setShowLongLoadingMessage] = useState(false)
  const [hasTimedOut, setHasTimedOut] = useState(false)
  const [loadingStartTime, setLoadingStartTime] = useState(null)
  const [error, setError] = useState('')
  const { user, profile } = useAuth()
  const router = useRouter()

  // Handle long loading states
  useEffect(() => {
    let longLoadingTimer = null
    
    if (loading && loadingStartTime) {
      longLoadingTimer = setTimeout(() => {
        if (loading) {
          setShowLongLoadingMessage(true)
          toast.warning('This is taking longer than expected...', {
            description: 'Your debate room is still being created. Please wait a moment.',
          })
        }
      }, 8000)
    }

    return () => {
      if (longLoadingTimer) clearTimeout(longLoadingTimer)
    }
  }, [loading, loadingStartTime])

  const handleRandomTopic = () => {
    const randomTopic = PRESET_TOPICS[Math.floor(Math.random() * PRESET_TOPICS.length)]
    setTopic(randomTopic)
    toast.success('Random topic selected!', {
      description: `"${randomTopic}"`,
    })
  }

  const resetLoadingState = () => {
    setLoading(false)
    setLoadingMessage('')
    setShowLongLoadingMessage(false)
    setHasTimedOut(false)
    setLoadingStartTime(null)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!user || !profile) return

    setLoading(true)
    setLoadingMessage(LOADING_MESSAGES.CREATING_GAME)
    setLoadingStartTime(Date.now())
    setError('')
    setShowLongLoadingMessage(false)
    setHasTimedOut(false)

    try {
      // Create the game with timeout
      const createGame = async () => {
        const { data: gameData, error: gameError } = await supabase
          .from('games')
          .insert({
            topic: topic.trim(),
            status: 'waiting'
          })
          .select()
          .single()

        if (gameError) throw gameError

        // Add creator as participant
        const { error: participantError } = await supabase
          .from('game_participants')
          .insert({
            game_id: gameData.id,
            user_id: user.id
          })

        if (participantError) throw participantError

        return gameData
      }

      const gameData = await withTimeout(
        createGame(),
        TIMEOUTS.MEDIUM,
        'Creating game room timed out'
      )

      toast.success('Debate room created!', {
        description: 'Redirecting to your new debate room...',
      })

      // Small delay to show success message
      setTimeout(() => {
        router.push(`/games/${gameData.id}`)
      }, 1000)

    } catch (err) {
      const isTimeout = err.message?.includes('timed out')
      
      if (isTimeout) {
        setHasTimedOut(true)
        toast.error('Creation timed out', {
          description: 'The operation took too long. Please try again.',
        })
      } else {
        setError(err.message || 'Failed to create game')
        toast.error('Failed to create game', {
          description: err.message || 'Something went wrong. Please try again.',
        })
      }
    } finally {
      if (!hasTimedOut) {
        resetLoadingState()
      }
    }
  }

  const handleRetry = () => {
    resetLoadingState()
    setError('')
    // Re-trigger form submission
    const form = document.querySelector('form')
    if (form) {
      form.requestSubmit()
    }
  }

  const handleCancel = () => {
    resetLoadingState()
    setError('')
    router.push('/dashboard')
  }

  if (!user || !profile) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full"
        />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 p-4">
      <div className="container mx-auto max-w-2xl py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="flex items-center gap-4 mb-8">
            <Button variant="ghost" asChild>
              <Link href="/dashboard">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Dashboard
              </Link>
            </Button>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-2xl">Create New Debate</CardTitle>
              <CardDescription>
                Start a new debate room and wait for an opponent to join
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ProgressiveLoading
                isLoading={loading}
                message={loadingMessage}
                showLongLoadingMessage={showLongLoadingMessage}
                duration={loadingStartTime ? Date.now() - loadingStartTime : 0}
                hasTimedOut={hasTimedOut}
                onRetry={handleRetry}
                onCancel={handleCancel}
              >
                <form onSubmit={handleSubmit} className="space-y-6">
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
                  <Label htmlFor="topic">Debate Topic</Label>
                  <div className="flex gap-2">
                    <Input
                      id="topic"
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      placeholder="Enter your debate topic..."
                      required
                      disabled={loading}
                      className="flex-1"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleRandomTopic}
                      disabled={loading}
                      size="icon"
                    >
                      <Dice6 className="h-4 w-4" />
                    </Button>
                  </div>
                  <p className="text-sm text-gray-500">
                    Click the dice to get a random topic, or write your own!
                  </p>
                </div>

                <div className="bg-gray-50 p-4 rounded-lg">
                  <h3 className="font-semibold text-gray-900 mb-2">How it works:</h3>
                  <ul className="text-sm text-gray-600 space-y-1">
                    <li>• You'll be the first participant in this debate room</li>
                    <li>• Other players can join your room to start the debate</li>
                    <li>• The AI moderator will evaluate arguments and award badges</li>
                    <li>• Winner is determined by argument quality or concession</li>
                  </ul>
                </div>

                <Button
                  type="submit"
                  className="w-full"
                  disabled={loading || !topic.trim()}
                  size="lg"
                >
                  {loading ? (
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                      className="w-4 h-4 border-2 border-white border-t-transparent rounded-full"
                    />
                  ) : (
                    <>
                      <Plus className="mr-2 h-4 w-4" />
                      Create Debate Room
                    </>
                  )}
                </Button>
              </form>
              </ProgressiveLoading>
            </CardContent>
          </Card>

          {/* Sample Topics */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.5 }}
            className="mt-8"
          >
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Popular Debate Topics</CardTitle>
                <CardDescription>
                  Click any topic to use it for your debate
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {PRESET_TOPICS.slice(0, 8).map((presetTopic, index) => (
                    <Button
                      key={index}
                      variant="ghost"
                      size="sm"
                      onClick={() => setTopic(presetTopic)}
                      disabled={loading}
                      className="justify-start h-auto text-left p-3 text-wrap"
                    >
                      {presetTopic}
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </motion.div>
      </div>
    </div>
  )
}