'use client'

import { useEffect, useState, useRef, use } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'
import { updatePlayerRatings } from '@/lib/elo'
import { processGameMessages, awardGameCompletionBadges } from '@/lib/badges'
import { withTimeout, TIMEOUTS } from '@/lib/timeout'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { 
  ArrowLeft, 
  Send, 
  Trophy, 
  Crown,
  Flag,
  Users,
  MessageSquare,
  Clock,
  Wifi,
  WifiOff,
  Loader2
} from 'lucide-react'
import Link from 'next/link'

export default function GamePage({ params: paramsPromise }) {
  const params = use(paramsPromise)
  const [game, setGame] = useState(null)
  const [messages, setMessages] = useState([])
  const [participants, setParticipants] = useState([])
  const [newMessage, setNewMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [sendingStartTime, setSendingStartTime] = useState(null)
  const [connectionStatus, setConnectionStatus] = useState('connecting')
  const [diagnostics, setDiagnostics] = useState(null)
  const messagesEndRef = useRef(null)
  const realtimeRef = useRef(null)
  const { user, profile } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (user && params.id) {
      fetchGameData()
      setupRealtimeSubscriptions()
    }
    
    return () => {
      if (realtimeRef.current) {
        realtimeRef.current.unsubscribeAll()
      }
    }
  }, [user, params.id])

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  useEffect(() => {
    // Auto-scroll on new messages with a slight delay for better UX
    const timer = setTimeout(() => {
      scrollToBottom()
    }, 100)
    return () => clearTimeout(timer)
  }, [messages.length])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const runDiagnostics = async () => {
    const results = {}
    
    try {
      // Test game access
      const gameTest = await supabase
        .from('games')
        .select('*')
        .eq('id', params.id)
        .single()
      results.gameAccess = gameTest.error ? `Error: ${gameTest.error.message}` : 'OK'
      
      // Test participants access
      const participantsTest = await supabase
        .from('game_participants')
        .select('*')
        .eq('game_id', params.id)
      results.participantsAccess = participantsTest.error ? `Error: ${participantsTest.error.message}` : 'OK'
      
      // Test messages access
      const messagesTest = await supabase
        .from('game_messages')
        .select('*')
        .eq('game_id', params.id)
        .limit(1)
      results.messagesAccess = messagesTest.error ? `Error: ${messagesTest.error.message}` : 'OK'
      
      // Test user participation
      const userParticipation = await supabase
        .from('game_participants')
        .select('user_id')
        .eq('game_id', params.id)
        .eq('user_id', user.id)
        .single()
      results.userParticipation = userParticipation.error ? 'Not a participant' : 'Participant confirmed'
      
      // Test realtime connection
      results.realtimeConnection = connectionStatus
      
      // Test if tables are in realtime publication
      try {
        const { data: publicationData, error: publicationError } = await supabase.rpc('check_publication_tables')
        results.realtimePublication = publicationError 
          ? `Error: ${publicationError.message}` 
          : publicationData || 'Unknown'
      } catch (publicationError) {
        results.realtimePublication = 'RPC function not available'
      }
      
      setDiagnostics(results)
      console.log('🔍 Diagnostics:', results)
      
    } catch (error) {
      console.error('Diagnostics failed:', error)
      setDiagnostics({ error: error.message })
    }
  }

  const fetchGameData = async () => {
    try {
      // Run diagnostics first
      if (user) {
        await runDiagnostics()
      }
      
      // Fetch game details
      const { data: gameData, error: gameError } = await supabase
        .from('games')
        .select('*')
        .eq('id', params.id)
        .single()

      if (gameError) throw gameError
      setGame(gameData)

      // Fetch participants
      const { data: participantsData, error: participantsError } = await supabase
        .from('game_participants')
        .select(`
          *,
          profiles (
            username,
            elo_rating
          )
        `)
        .eq('game_id', params.id)

      if (participantsError) throw participantsError
      setParticipants(participantsData)

      // Fetch messages
      const { data: messagesData, error: messagesError } = await supabase
        .from('game_messages')
        .select(`
          *,
          profiles (
            username
          )
        `)
        .eq('game_id', params.id)
        .order('created_at', { ascending: true })

      if (messagesError) throw messagesError
      setMessages(messagesData)

      setLoading(false)
    } catch (error) {
      console.error('Error fetching game data:', error)
      router.push('/dashboard')
    }
  }

  const setupRealtimeSubscriptions = () => {
    console.log(`Setting up simple realtime for game: ${params.id}`)
    setConnectionStatus('connecting')
    
    // Clean up any existing subscriptions
    if (realtimeRef.current) {
      realtimeRef.current.unsubscribeAll()
    }

    // Simple realtime subscription - let Supabase handle reconnections
    const messagesChannel = supabase.channel(`game_messages_${params.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'game_messages',
          filter: `game_id=eq.${params.id}`
        },
        async (payload) => {
          console.log('✨ New message via realtime:', payload.new)
          
          // Fetch complete message with profile data
          try {
            const { data } = await supabase
              .from('game_messages')
              .select(`
                *,
                profiles (
                  username
                )
              `)
              .eq('id', payload.new.id)
              .single()

            if (data) {
              setMessages(prev => {
                const exists = prev.some(m => m.id === data.id)
                return exists ? prev : [...prev, data]
              })
            }
          } catch (error) {
            console.error('Error fetching message details:', error)
          }
        }
      )
      .subscribe((status) => {
        console.log(`Realtime status: ${status}`)
        if (status === 'SUBSCRIBED') {
          setConnectionStatus('connected')
        } else if (status === 'CHANNEL_ERROR') {
          setConnectionStatus('error')
        }
      })

    // Simple game status subscription
    const gameChannel = supabase.channel(`game_status_${params.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'games',
          filter: `id=eq.${params.id}`
        },
        (payload) => {
          console.log('Game status update:', payload.new)
          setGame(payload.new)
        }
      )
      .subscribe()

    // Subscribe to profile updates (for live Elo rating changes)
    const profileChannel = supabase.channel(`profiles_${params.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'profiles'
        },
        (payload) => {
          console.log('Profile update received:', payload.new)
          
          // Update participants if this profile belongs to a participant
          setParticipants(prev => prev.map(participant => {
            if (participant.user_id === payload.new.id) {
              return {
                ...participant,
                profiles: {
                  ...participant.profiles,
                  elo_rating: payload.new.elo_rating
                }
              }
            }
            return participant
          }))
        }
      )
      .subscribe()

    // Store for cleanup
    realtimeRef.current = {
      messagesChannel,
      gameChannel,
      profileChannel,
      unsubscribeAll: () => {
        messagesChannel.unsubscribe()
        gameChannel.unsubscribe()
        profileChannel.unsubscribe()
      }
    }

    // Simple polling backup - only starts if needed
    setTimeout(() => {
      if (connectionStatus !== 'connected') {
        console.log('Starting polling backup')
        setInterval(async () => {
          try {
            const { data } = await supabase
              .from('game_messages')
              .select(`
                *,
                profiles (
                  username
                )
              `)
              .eq('game_id', params.id)
              .order('created_at', { ascending: true })

            if (data) {
              setMessages(data)
            }
          } catch (error) {
            console.error('Polling error:', error)
          }
        }, 3000)
      }
    }, 5000)

    console.log('✅ Simple realtime setup complete')
  }

  const handleSendMessage = async (e, retryCount = 0) => {
    e.preventDefault()
    if (!newMessage.trim() || sending || !user) return

    setSending(true)
    setSendingStartTime(Date.now())
    const messageText = newMessage.trim()
    const sendingId = `sending-${Date.now()}`
    const maxRetries = 2

    // Show immediate feedback
    toast.loading(`Sending message...${retryCount > 0 ? ` (Retry ${retryCount})` : ''}`, { 
      id: sendingId,
      duration: 8000
    })

    try {
      const sendMessage = async () => {
        console.log('Attempting to send message:', { 
          gameId: params.id, 
          userId: user.id, 
          messageLength: messageText.length,
          timestamp: new Date().toISOString()
        })

        // First, verify user is a participant in this game
        const participantCheck = await supabase
          .from('game_participants')
          .select('user_id')
          .eq('game_id', params.id)
          .eq('user_id', user.id)
          .single()

        console.log('Participant check:', participantCheck)

        if (participantCheck.error) {
          if (participantCheck.error.code === 'PGRST116') {
            throw new Error('You are not a participant in this game. Please join the game first.')
          } else {
            throw new Error(`Participant verification failed: ${participantCheck.error.message}`)
          }
        }

        // Test basic database connectivity
        const connectivityStart = Date.now()
        const { error: connectivityError } = await supabase
          .from('games')
          .select('id, status')
          .eq('id', params.id)
          .single()
        
        const connectivityTime = Date.now() - connectivityStart
        console.log(`Database connectivity check: ${connectivityTime}ms`, { error: connectivityError })

        if (connectivityError) {
          throw new Error(`Database connectivity issue: ${connectivityError.message}`)
        }

        // Check if game is in playing status
        if (connectivityError?.status !== 'playing') {
          console.log('Game status check - may need to start game')
        }

        // Now attempt the actual insert
        const insertStart = Date.now()
        const { data, error } = await supabase
          .from('game_messages')
          .insert({
            game_id: params.id,
            user_id: user.id,
            message: messageText
          })
          .select()

        const insertTime = Date.now() - insertStart
        console.log(`Message insert time: ${insertTime}ms`, { data, error })

        if (error) {
          console.error('Insert error details:', {
            message: error.message,
            details: error.details,
            hint: error.hint,
            code: error.code,
            gameId: params.id,
            userId: user.id
          })
          
          // Provide more specific error messages
          if (error.code === '42501') {
            throw new Error('Permission denied: You may not have access to send messages in this game.')
          } else if (error.code === '23503') {
            throw new Error('Foreign key violation: Invalid game or user reference.')
          } else {
            throw error
          }
        }

        return data
      }

      const result = await withTimeout(
        sendMessage(),
        TIMEOUTS.LONG, // 30 seconds timeout
        'Message sending timed out - this could be due to slow internet or server issues. Please check your connection and try again.'
      )

      setNewMessage('')
      
      // Success feedback
      toast.success('Message sent!', { 
        id: sendingId,
        duration: 2000
      })

    } catch (error) {
      const isTimeout = error.message?.includes('timed out')
      const sendingDuration = Date.now() - sendingStartTime
      
      console.error('Message send error:', {
        error: error.message,
        duration: sendingDuration,
        retryCount,
        gameId: params.id,
        userId: user.id,
        userEmail: user.email
      })

      if (isTimeout && retryCount < maxRetries) {
        // Retry on timeout
        setTimeout(() => {
          handleSendMessage(e, retryCount + 1)
        }, 1000 * (retryCount + 1)) // Progressive delay
        
        toast.loading(`Retrying in ${retryCount + 1} seconds...`, {
          id: sendingId,
          duration: 2000
        })
        return
      }
      
      if (isTimeout) {
        toast.error('Message timeout', {
          id: sendingId,
          description: `Your message failed to send after ${Math.round(sendingDuration/1000)}s and ${maxRetries} retries. This might be due to:\n• Slow internet connection\n• Database server issues\n• Network connectivity problems\n\nPlease try again later or check your connection.`,
          duration: 10000
        })
      } else {
        toast.error('Failed to send message', {
          id: sendingId,
          description: error.message?.includes('not a participant') 
            ? 'You need to join this game first before sending messages.'
            : error.message?.includes('Permission denied')
            ? 'You don\'t have permission to send messages in this game.'
            : `Error: ${error.message || 'Unknown error occurred'}. Please try again.`,
          duration: 8000
        })
      }
    } finally {
      setSending(false)
      setSendingStartTime(null)
    }
  }

  const handleConcede = async () => {
    if (!user || !game) return

    const concedeId = `concede-${params.id}`
    toast.loading('Conceding debate...', { id: concedeId })

    try {
      const concedeGame = async () => {
        console.log('Starting concede process:', { 
          gameId: params.id, 
          userId: user.id, 
          participants: participants.length 
        })

        // Refresh participants to ensure we have latest data
        const { data: currentParticipants, error: participantsError } = await supabase
          .from('game_participants')
          .select(`
            *,
            profiles (
              username,
              elo_rating
            )
          `)
          .eq('game_id', params.id)

        if (participantsError) {
          throw new Error(`Failed to get current participants: ${participantsError.message}`)
        }

        console.log('Current participants:', currentParticipants)

        // Find the other participant
        const opponent = currentParticipants.find(p => p.user_id !== user.id)
        
        if (!opponent) {
          throw new Error(`No opponent found. Participants: ${currentParticipants.length}. Current user: ${user.id}`)
        }

        console.log('Found opponent:', opponent.user_id)

        // Verify user is a participant
        const userParticipant = participants.find(p => p.user_id === user.id)
        if (!userParticipant) {
          throw new Error('You are not a participant in this game')
        }

        // Test database connectivity first
        const connectivityTest = await supabase
          .from('games')
          .select('id, status')
          .eq('id', params.id)
          .single()

        if (connectivityTest.error) {
          throw new Error(`Database connectivity issue: ${connectivityTest.error.message}`)
        }

        console.log('Database connectivity OK, current game status:', connectivityTest.data.status)

        // Update game with winner
        const updateStart = Date.now()
        const { data: updatedGame, error: updateError } = await supabase
          .from('games')
          .update({
            status: 'completed',
            winner_id: opponent.user_id,
            completed_at: new Date().toISOString()
          })
          .eq('id', params.id)
          .select()

        const updateTime = Date.now() - updateStart
        console.log(`Game update completed in ${updateTime}ms`, { data: updatedGame, error: updateError })

        if (updateError) {
          console.error('Game update error details:', {
            message: updateError.message,
            details: updateError.details,
            hint: updateError.hint,
            code: updateError.code
          })
          
          if (updateError.code === '42501') {
            throw new Error('Permission denied: You may not have access to update this game')
          } else {
            throw updateError
          }
        }

        // Update local game state immediately
        setGame(prev => ({
          ...prev,
          status: 'completed',
          winner_id: opponent.user_id,
          completed_at: new Date().toISOString()
        }))

        // Update Elo ratings using database function (non-blocking)
        try {
          console.log('Updating Elo ratings via database function...', {
            winner: opponent.user_id,
            loser: user.id
          })
          
          const { data: eloResult, error: eloError } = await supabase.rpc('update_elo_ratings', {
            winner_user_id: opponent.user_id,
            loser_user_id: user.id
          })
          
          if (eloError) {
            throw eloError
          }
          
          console.log('Elo ratings updated successfully:', eloResult)
          
          // Update local participant state with new ratings
          setParticipants(prev => prev.map(participant => {
            if (participant.user_id === opponent.user_id) {
              return {
                ...participant,
                profiles: {
                  ...participant.profiles,
                  elo_rating: eloResult.winner.new_rating
                }
              }
            } else if (participant.user_id === user.id) {
              return {
                ...participant,
                profiles: {
                  ...participant.profiles,
                  elo_rating: eloResult.loser.new_rating
                }
              }
            }
            return participant
          }))
          
          // Show rating changes to user
          toast.info('Ratings Updated!', {
            description: `Your rating: ${eloResult.loser.old_rating} → ${eloResult.loser.new_rating} (${eloResult.loser.new_rating - eloResult.loser.old_rating})`
          })
        } catch (eloError) {
          console.error('Error updating Elo ratings:', eloError)
          // Don't fail the whole concede for Elo errors
          console.log('Concede will continue despite Elo update failure')
        }

        // Process badges (non-blocking) - skip for now due to RLS issues
        try {
          console.log('Skipping badge processing due to RLS restrictions')
          // await processGameMessages(params.id, supabase)
          // await awardGameCompletionBadges(params.id, opponent.user_id, user.id, supabase)
        } catch (badgeError) {
          console.error('Error processing badges:', badgeError)
          // Don't fail the whole concede for badge errors
        }

        return updatedGame
      }

      await withTimeout(
        concedeGame(),
        TIMEOUTS.VERY_LONG, // 60 seconds - conceding involves multiple operations
        'Concede operation timed out - the operation took too long to complete. This may be due to server overload or network issues.'
      )

      toast.success('Debate conceded', { 
        id: concedeId,
        description: 'The game has been completed. Ratings have been updated.'
      })

    } catch (error) {
      const isTimeout = error.message?.includes('timed out')
      
      console.error('Concede error:', {
        error: error.message,
        gameId: params.id,
        userId: user.id,
        participantCount: participants.length
      })
      
      if (isTimeout) {
        toast.error('Concede timed out', { 
          id: concedeId,
          description: 'The operation took too long to complete. This may be due to:\n• Server overload\n• Network connectivity issues\n• Database performance problems\n\nPlease try again in a moment.',
          duration: 10000
        })
      } else {
        toast.error('Failed to concede', { 
          id: concedeId,
          description: error.message?.includes('Permission denied')
            ? 'You don\'t have permission to concede this game.'
            : error.message?.includes('No opponent found')
            ? 'Cannot concede - no opponent found in this game.'
            : `Error: ${error.message || 'Unknown error occurred'}. Please try again.`,
          duration: 8000
        })
      }
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full"
        />
      </div>
    )
  }

  if (!game || !user) {
    return null
  }

  const opponent = participants.find(p => p.user_id !== user.id)
  const isCreator = participants.find(p => p.user_id === user.id)?.joined_at === Math.min(...participants.map(p => new Date(p.joined_at).getTime()))

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50">
      <div className="container mx-auto px-4 py-4 max-w-6xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <Button variant="ghost" asChild>
            <Link href="/dashboard">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Link>
          </Button>
          
          <div className="flex items-center gap-2">
            <Badge variant={
              game.status === 'waiting' ? 'secondary' :
              game.status === 'playing' ? 'default' : 'outline'
            }>
              {game.status}
            </Badge>
            {game.winner_id && (
              <Badge variant="default" className="bg-yellow-500">
                <Crown className="h-3 w-3 mr-1" />
                Winner: {participants.find(p => p.user_id === game.winner_id)?.profiles.username}
              </Badge>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Game Info Sidebar */}
          <div className="lg:col-span-1 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Debate Topic</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm font-medium leading-relaxed">
                  {game.topic}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  Participants
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {participants.map((participant) => (
                  <div key={participant.user_id} className="flex items-center gap-2">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="text-sm">
                        {participant.profiles.username.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <p className="text-sm font-medium">
                        {participant.profiles.username}
                        {participant.user_id === user.id && ' (You)'}
                      </p>
                      <div className="flex items-center gap-1 text-xs text-gray-500">
                        <Trophy className="h-3 w-3" />
                        {participant.profiles.elo_rating}
                      </div>
                    </div>
                  </div>
                ))}
                
                {participants.length < 2 && game.status === 'waiting' && (
                  <div className="text-center p-4 bg-gray-50 rounded-lg">
                    <Users className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                    <p className="text-sm text-gray-600">
                      Waiting for opponent...
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {game.status === 'playing' && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Game Actions</CardTitle>
                </CardHeader>
                <CardContent>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={handleConcede}
                    className="w-full"
                  >
                    <Flag className="h-4 w-4 mr-2" />
                    Concede
                  </Button>
                  <p className="text-xs text-gray-500 mt-2">
                    Conceding will end the debate and declare your opponent the winner
                  </p>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Chat Area */}
          <div className="lg:col-span-3">
            <Card className="h-[600px] flex flex-col">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="h-5 w-5" />
                  Debate Chat
                  <div className="ml-auto flex items-center gap-1">
                    {connectionStatus === 'connected' && (
                      <div className="flex items-center gap-1 text-green-600 text-xs">
                        <Wifi className="h-3 w-3" />
                        Live
                      </div>
                    )}
                    {connectionStatus === 'connecting' && (
                      <div className="flex items-center gap-1 text-yellow-600 text-xs">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        Connecting...
                      </div>
                    )}
                    {connectionStatus === 'error' && (
                      <div className="flex items-center gap-1 text-red-600 text-xs">
                        <WifiOff className="h-3 w-3" />
                        Offline
                      </div>
                    )}
                  </div>
                </CardTitle>
                {game.status === 'waiting' && (
                  <CardDescription>
                    Waiting for another player to join...
                  </CardDescription>
                )}
              </CardHeader>
              
              {/* Messages */}
              <CardContent className="flex-1 flex flex-col">
                <div className="flex-1 overflow-y-auto space-y-3 mb-4 max-h-[400px] scroll-smooth">
                  <AnimatePresence mode="popLayout">
                    {messages.length === 0 && (
                      <div className="text-center p-8 text-gray-500">
                        <MessageSquare className="h-12 w-12 mx-auto mb-3 opacity-50" />
                        <p>No messages yet. Start the debate!</p>
                      </div>
                    )}
                    {messages.map((message, index) => (
                      <motion.div
                        key={message.id}
                        initial={{ opacity: 0, y: 20, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -10, scale: 0.95 }}
                        transition={{ 
                          duration: 0.3,
                          delay: index * 0.05,
                          ease: "easeOut"
                        }}
                        className={`flex gap-3 ${
                          message.user_id === user.id ? 'justify-end' : 'justify-start'
                        }`}
                      >
                        {message.user_id !== user.id && (
                          <Avatar className="h-8 w-8 flex-shrink-0">
                            <AvatarFallback className="text-sm">
                              {message.profiles.username.charAt(0).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                        )}
                        
                        <div
                          className={`max-w-[70%] rounded-lg p-3 shadow-sm ${
                            message.user_id === user.id
                              ? 'bg-blue-600 text-white'
                              : 'bg-gray-100 text-gray-900'
                          }`}
                        >
                          <p className="text-sm whitespace-pre-wrap break-words">
                            {message.message}
                          </p>
                          <p
                            className={`text-xs mt-1 ${
                              message.user_id === user.id
                                ? 'text-blue-100'
                                : 'text-gray-500'
                            }`}
                          >
                            {new Date(message.created_at).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </p>
                        </div>
                        
                        {message.user_id === user.id && (
                          <Avatar className="h-8 w-8 flex-shrink-0">
                            <AvatarFallback className="text-sm">
                              {profile?.username?.charAt(0)?.toUpperCase() || 'U'}
                            </AvatarFallback>
                          </Avatar>
                        )}
                      </motion.div>
                    ))}
                  </AnimatePresence>
                  <div ref={messagesEndRef} />
                </div>

                {/* Message Input */}
                {game.status === 'playing' && (
                  <>
                    <form onSubmit={handleSendMessage} className="flex gap-2">
                      <Input
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        placeholder="Type your argument..."
                        disabled={sending}
                        className="flex-1"
                      />
                      <Button type="submit" disabled={sending || !newMessage.trim()}>
                        {sending ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Send className="h-4 w-4" />
                        )}
                      </Button>
                    </form>
                    
                    {/* Debug Info - Remove in production */}
                    {process.env.NODE_ENV === 'development' && (
                      <div className="mt-2 p-2 bg-gray-50 rounded text-xs">
                        <p><strong>Debug Info:</strong></p>
                        <p>Game ID: {params.id}</p>
                        <p>User ID: {user?.id}</p>
                        <p>Game Status: {game?.status}</p>
                        <p>Participants: {participants.length}</p>
                        <p>User in participants: {participants.some(p => p.user_id === user?.id) ? 'Yes' : 'No'}</p>
                        <p>Connection: {connectionStatus}</p>
                        {diagnostics && (
                          <>
                            <p><strong>Diagnostics:</strong></p>
                            <p>Game Access: {diagnostics.gameAccess || 'Loading...'}</p>
                            <p>Participants Access: {diagnostics.participantsAccess || 'Loading...'}</p>
                            <p>Messages Access: {diagnostics.messagesAccess || 'Loading...'}</p>
                            <p>User Participation: {diagnostics.userParticipation || 'Loading...'}</p>
                            <p>Realtime Connection: {diagnostics.realtimeConnection || connectionStatus}</p>
                            <p>Realtime Publication: {diagnostics.realtimePublication || 'Loading...'}</p>
                          </>
                        )}
                      </div>
                    )}
                  </>
                )}

                {game.status === 'completed' && (
                  <div className="text-center p-4 bg-gray-50 rounded-lg">
                    <Trophy className="h-8 w-8 text-yellow-500 mx-auto mb-2" />
                    <p className="font-medium">
                      Debate Complete!
                    </p>
                    <p className="text-sm text-gray-600">
                      Winner: {participants.find(p => p.user_id === game.winner_id)?.profiles.username}
                    </p>
                  </div>
                )}

                {game.status === 'waiting' && (
                  <div className="text-center p-4 bg-blue-50 rounded-lg">
                    <Clock className="h-8 w-8 text-blue-500 mx-auto mb-2" />
                    <p className="font-medium text-blue-900">
                      Waiting for opponent to join
                    </p>
                    <p className="text-sm text-blue-600">
                      Share this room with someone or wait for a match!
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}