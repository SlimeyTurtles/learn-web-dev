'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'
import { runDiagnostics } from '@/lib/diagnostics'
import { withTimeout, TIMEOUTS } from '@/lib/timeout'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { 
  Trophy, 
  Users, 
  Plus, 
  LogOut, 
  Crown,
  MessageSquare,
  TrendingUp
} from 'lucide-react'

export default function DashboardPage() {
  const { user, profile, loading, signOut } = useAuth()
  const [games, setGames] = useState([])
  const [userBadges, setUserBadges] = useState([])
  const [loadingData, setLoadingData] = useState(true)
  const router = useRouter()

  useEffect(() => {
    if (!loading && !user) {
      router.push('/auth/login')
      return
    }

    if (user && profile) {
      fetchUserData()
    }
  }, [user, profile, loading, router])

  const fetchUserData = async () => {
    const startTime = Date.now()
    console.log('Fetching dashboard data for user:', user.id)
    
    try {
      // Add timeout wrapper for the entire fetch operation
      await withTimeout(
        (async () => {
          // Simplified games query - get participant games first, then game details
          const { data: participantData, error: participantError } = await supabase
            .from('game_participants')
            .select('game_id')
            .eq('user_id', user.id)
            .limit(10)

          console.log('User participates in games:', participantData)

          if (participantError) {
            console.error('Error fetching participant data:', participantError)
            setGames([])
          } else if (participantData && participantData.length > 0) {
            const gameIds = participantData.map(p => p.game_id)
            
            const { data: gamesData, error: gamesError } = await supabase
              .from('games')
              .select('*')
              .in('id', gameIds)
              .order('created_at', { ascending: false })
              .limit(5)

            console.log('Games data:', gamesData)
            
            if (gamesError) {
              console.error('Error fetching games:', gamesError)
              setGames([])
            } else {
              setGames(gamesData || [])
            }
          } else {
            setGames([])
          }

          // Simplified badges query - skip if it might be causing issues
          try {
            const { data: badgesData, error: badgesError } = await supabase
              .from('user_badges')
              .select(`
                count,
                badges (
                  name,
                  description
                )
              `)
              .eq('user_id', user.id)
              .order('count', { ascending: false })
              .limit(10)

            console.log('Badges data:', badgesData)

            if (badgesError) {
              console.error('Error fetching badges:', badgesError)
              setUserBadges([])
            } else {
              setUserBadges(badgesData || [])
            }
          } catch (badgeError) {
            console.error('Badge query failed:', badgeError)
            setUserBadges([])
          }
        })(),
        TIMEOUTS.LONG, // 30 seconds timeout for dashboard data
        'Dashboard data loading timed out'
      )

      const duration = Date.now() - startTime
      console.log(`Dashboard data loaded successfully in ${duration}ms`)

    } catch (error) {
      const duration = Date.now() - startTime
      console.error(`Dashboard data loading failed after ${duration}ms:`, error)
      
      // Set empty states on error/timeout
      setGames([])
      setUserBadges([])
      
      if (error.message?.includes('timed out')) {
        console.error('Dashboard loading timed out - this may indicate database performance issues')
      }
    } finally {
      setLoadingData(false)
    }
  }

  const handleSignOut = async () => {
    await signOut()
    router.push('/')
  }

  if (loading || loadingData) {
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

  if (!user || !profile) {
    return null
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-4"
          >
            <Button variant="ghost" size="lg" className="p-0" asChild>
              <Link href="/profile">
                <Avatar className="h-12 w-12">
                  <AvatarFallback className="bg-purple-100 text-purple-700 text-lg font-bold">
                    {profile.username.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
              </Link>
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Welcome back, {profile.username}!
              </h1>
              <div className="flex items-center gap-2 text-gray-600">
                <Trophy className="h-4 w-4" />
                <span>Elo Rating: {profile.elo_rating}</span>
              </div>
            </div>
          </motion.div>
          
          <div className="flex items-center gap-2">
            {profile.is_admin && (
              <Button variant="destructive" asChild>
                <Link href="/admin">
                  Admin Panel
                </Link>
              </Button>
            )}
            <Button 
              variant="secondary" 
              onClick={() => runDiagnostics()}
              className="text-xs"
            >
              🔧 Debug
            </Button>
            <Button variant="outline" onClick={handleSignOut}>
              <LogOut className="mr-2 h-4 w-4" />
              Sign Out
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Quick Actions */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="lg:col-span-2"
          >
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="h-5 w-5" />
                  Quick Actions
                </CardTitle>
                <CardDescription>
                  Start a new debate or join an existing one
                </CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Button 
                  size="lg" 
                  className="h-24 flex flex-col gap-2"
                  onClick={() => router.push('/games/create')}
                >
                  <Plus className="h-6 w-6" />
                  Create New Game
                </Button>
                <Button 
                  variant="outline" 
                  size="lg" 
                  className="h-24 flex flex-col gap-2"
                  onClick={() => router.push('/games/join')}
                >
                  <Users className="h-6 w-6" />
                  Join Game
                </Button>
              </CardContent>
            </Card>
          </motion.div>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Your Stats
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Games Played</span>
                  <span className="font-bold">{games.length}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Badges Earned</span>
                  <span className="font-bold">
                    {userBadges.reduce((total, badge) => total + badge.count, 0)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Current Rank</span>
                  <Badge variant="secondary">
                    {profile.elo_rating >= 1600 ? 'Expert' : 
                     profile.elo_rating >= 1400 ? 'Advanced' : 
                     profile.elo_rating >= 1200 ? 'Intermediate' : 'Beginner'}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
          {/* Recent Games */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <Card>
              <CardHeader>
                <CardTitle>Recent Games</CardTitle>
                <CardDescription>
                  Your latest debate matches
                </CardDescription>
              </CardHeader>
              <CardContent>
                {games.length === 0 ? (
                  <p className="text-gray-500 text-center py-4">
                    No games played yet. Start your first debate!
                  </p>
                ) : (
                  <div className="space-y-3">
                    {games.map((game) => (
                      <div
                        key={game.id}
                        className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                      >
                        <div>
                          <p className="font-medium text-sm truncate max-w-40">
                            {game.topic}
                          </p>
                          <p className="text-xs text-gray-500">
                            {new Date(game.created_at).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {game.winner_id === user.id && (
                            <Crown className="h-4 w-4 text-yellow-500" />
                          )}
                          <Badge 
                            variant={
                              game.status === 'completed' ? 'default' : 
                              game.status === 'playing' ? 'secondary' : 'outline'
                            }
                          >
                            {game.status}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Badges */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <Card>
              <CardHeader>
                <CardTitle>Your Badges</CardTitle>
                <CardDescription>
                  Achievements earned in debates
                </CardDescription>
              </CardHeader>
              <CardContent>
                {userBadges.length === 0 ? (
                  <p className="text-gray-500 text-center py-4">
                    No badges earned yet. Participate in debates to earn them!
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    {userBadges.slice(0, 6).map((userBadge) => (
                      <div
                        key={userBadge.id}
                        className="flex items-center gap-2 p-2 bg-gray-50 rounded-lg"
                      >
                        <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                          <Trophy className="h-4 w-4 text-purple-600" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">
                            {userBadge.badges.name}
                          </p>
                          <p className="text-xs text-gray-500">
                            x{userBadge.count}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </div>
  )
}