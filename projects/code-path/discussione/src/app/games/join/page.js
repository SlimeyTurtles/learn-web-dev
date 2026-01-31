'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'
import { withTimeout, TIMEOUTS, LOADING_MESSAGES } from '@/lib/timeout'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { 
  ArrowLeft, 
  Users, 
  Clock, 
  MessageSquare,
  RefreshCw,
  Trophy
} from 'lucide-react'
import Link from 'next/link'

export default function JoinGamePage() {
  const [games, setGames] = useState([])
  const [loading, setLoading] = useState(true)
  const [joining, setJoining] = useState(null)
  const { user, profile } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (user) {
      fetchAvailableGames()
    }
  }, [user])

  const fetchAvailableGames = async () => {
    try {
      // Fetch games that are waiting for players and not created by current user
      const { data: gamesData, error } = await supabase
        .from('games')
        .select(`
          *,
          game_participants (
            user_id,
            profiles (
              username,
              elo_rating
            )
          )
        `)
        .eq('status', 'waiting')
        .order('created_at', { ascending: false })

      if (error) throw error

      // Filter out games where current user is already a participant
      const availableGames = gamesData.filter(game => 
        !game.game_participants.some(p => p.user_id === user.id)
      )

      setGames(availableGames)
    } catch (error) {
      console.error('Error fetching games:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleJoinGame = async (gameId) => {
    if (!user || joining) return

    setJoining(gameId)
    toast.loading('Joining debate...', { id: `join-${gameId}` })

    try {
      const joinGame = async () => {
        // First check if game is still available and has space
        const { data: gameCheck, error: checkError } = await supabase
          .from('games')
          .select(`
            *,
            game_participants (user_id)
          `)
          .eq('id', gameId)
          .eq('status', 'waiting')
          .single()

        if (checkError) throw checkError
        
        if (!gameCheck) {
          throw new Error('Game is no longer available')
        }

        if (gameCheck.game_participants.length >= 2) {
          throw new Error('Game is already full')
        }

        // Add user as participant with a transaction-like approach
        const { error: participantError } = await supabase
          .from('game_participants')
          .insert({
            game_id: gameId,
            user_id: user.id
          })

        if (participantError) {
          // Check if it's a duplicate error (user already joined)
          if (participantError.code === '23505') {
            throw new Error('You have already joined this game')
          }
          throw participantError
        }

        // Now check how many participants we have and update status accordingly
        const { count: participantCount, error: countError } = await supabase
          .from('game_participants')
          .select('*', { count: 'exact', head: true })
          .eq('game_id', gameId)

        if (countError) throw countError

        // Only update to playing if we now have exactly 2 participants
        if (participantCount === 2) {
          const { error: updateError } = await supabase
            .from('games')
            .update({ status: 'playing' })
            .eq('id', gameId)
            .eq('status', 'waiting') // Extra safety check

          if (updateError) throw updateError
        }

        return gameId
      }

      await withTimeout(
        joinGame(),
        TIMEOUTS.MEDIUM,
        'Joining game timed out'
      )

      toast.success('Successfully joined!', { 
        id: `join-${gameId}`,
        description: 'Redirecting to the debate room...'
      })

      // Small delay to show success message
      setTimeout(() => {
        router.push(`/games/${gameId}`)
      }, 1000)

    } catch (error) {
      const isTimeout = error.message?.includes('timed out')
      
      if (isTimeout) {
        toast.error('Join timed out', { 
          id: `join-${gameId}`,
          description: 'The operation took too long. Please try again.'
        })
      } else {
        toast.error('Failed to join game', { 
          id: `join-${gameId}`,
          description: error.message || 'Something went wrong. Please try again.'
        })
      }
      
      console.error('Error joining game:', error)
      setJoining(null)
    }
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
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-50 p-4">
      <div className="container mx-auto max-w-4xl py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-4">
              <Button variant="ghost" asChild>
                <Link href="/dashboard">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Dashboard
                </Link>
              </Button>
            </div>
            <Button 
              variant="outline" 
              onClick={fetchAvailableGames}
              disabled={loading}
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>

          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Join a Debate</h1>
            <p className="text-gray-600">
              Find an ongoing debate room and join the discussion
            </p>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                className="w-8 h-8 border-2 border-purple-600 border-t-transparent rounded-full"
              />
            </div>
          ) : games.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center py-12"
            >
              <MessageSquare className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">No Games Available</h3>
              <p className="text-gray-600 mb-6">
                There are no open debate rooms at the moment. Why not create one?
              </p>
              <Button asChild>
                <Link href="/games/create">
                  Create New Debate
                </Link>
              </Button>
            </motion.div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {games.map((game, index) => (
                <motion.div
                  key={game.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1, duration: 0.5 }}
                >
                  <Card className="h-full hover:shadow-lg transition-shadow">
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <CardTitle className="text-lg line-clamp-2 mb-2">
                            {game.topic}
                          </CardTitle>
                          <CardDescription className="flex items-center gap-2">
                            <Clock className="h-4 w-4" />
                            Created {new Date(game.created_at).toLocaleDateString()}
                          </CardDescription>
                        </div>
                        <Badge variant="secondary">
                          Waiting
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        {/* Current Participants */}
                        <div>
                          <h4 className="text-sm font-medium text-gray-700 mb-2">
                            Current Participants ({game.game_participants.length}/2)
                          </h4>
                          <div className="space-y-2">
                            {game.game_participants.map((participant) => (
                              <div 
                                key={participant.user_id} 
                                className="flex items-center gap-2"
                              >
                                <Avatar className="h-6 w-6">
                                  <AvatarFallback className="text-xs">
                                    {participant.profiles.username.charAt(0).toUpperCase()}
                                  </AvatarFallback>
                                </Avatar>
                                <span className="text-sm font-medium">
                                  {participant.profiles.username}
                                </span>
                                <div className="flex items-center gap-1 text-xs text-gray-500">
                                  <Trophy className="h-3 w-3" />
                                  {participant.profiles.elo_rating}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        <Button
                          onClick={() => handleJoinGame(game.id)}
                          disabled={joining === game.id}
                          className="w-full"
                        >
                          {joining === game.id ? (
                            <motion.div
                              animate={{ rotate: 360 }}
                              transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                              className="w-4 h-4 border-2 border-white border-t-transparent rounded-full"
                            />
                          ) : (
                            <>
                              <Users className="mr-2 h-4 w-4" />
                              Join Debate
                            </>
                          )}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}

          {/* Quick Create Option */}
          {games.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.5 }}
              className="mt-8 text-center"
            >
              <Card>
                <CardContent className="pt-6">
                  <h3 className="text-lg font-semibold mb-2">
                    Don't see a topic you like?
                  </h3>
                  <p className="text-gray-600 mb-4">
                    Create your own debate room and choose your own topic
                  </p>
                  <Button asChild variant="outline">
                    <Link href="/games/create">
                      Create New Debate
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </motion.div>
      </div>
    </div>
  )
}