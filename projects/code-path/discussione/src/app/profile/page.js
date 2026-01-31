'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'
import { getPlayerRank } from '@/lib/elo'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { 
  ArrowLeft, 
  Trophy, 
  Crown,
  TrendingUp,
  Calendar,
  Edit3,
  Save,
  X,
  Target
} from 'lucide-react'
import Link from 'next/link'

export default function ProfilePage() {
  const { user, profile, updateProfile } = useAuth()
  const [userBadges, setUserBadges] = useState([])
  const [recentGames, setRecentGames] = useState([])
  const [stats, setStats] = useState({
    totalGames: 0,
    wins: 0,
    losses: 0,
    winRate: 0
  })
  const [editing, setEditing] = useState(false)
  const [newUsername, setNewUsername] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const router = useRouter()

  useEffect(() => {
    if (user && profile) {
      setNewUsername(profile.username)
      fetchProfileData()
    } else if (!user) {
      router.push('/auth/login')
    }
  }, [user, profile, router])

  const fetchProfileData = async () => {
    try {
      // Fetch user badges
      const { data: badgesData } = await supabase
        .from('user_badges')
        .select(`
          *,
          badges (
            name,
            description,
            image_url
          )
        `)
        .eq('user_id', user.id)
        .order('count', { ascending: false })

      setUserBadges(badgesData || [])

      // Fetch recent games and calculate stats
      const { data: gamesData } = await supabase
        .from('games')
        .select(`
          *,
          game_participants!inner (
            user_id
          )
        `)
        .eq('game_participants.user_id', user.id)
        .eq('status', 'completed')
        .order('completed_at', { ascending: false })
        .limit(10)

      const games = gamesData || []
      setRecentGames(games)

      // Calculate stats
      const totalGames = games.length
      const wins = games.filter(game => game.winner_id === user.id).length
      const losses = totalGames - wins
      const winRate = totalGames > 0 ? (wins / totalGames) * 100 : 0

      setStats({ totalGames, wins, losses, winRate })
    } catch (error) {
      console.error('Error fetching profile data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSaveProfile = async () => {
    if (!newUsername.trim() || newUsername === profile.username) {
      setEditing(false)
      return
    }

    setSaving(true)
    
    const { error } = await updateProfile({ username: newUsername.trim() })
    
    if (error) {
      console.error('Error updating profile:', error)
    } else {
      setEditing(false)
    }
    
    setSaving(false)
  }

  const handleCancelEdit = () => {
    setNewUsername(profile.username)
    setEditing(false)
  }

  if (loading || !profile) {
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

  const playerRank = getPlayerRank(profile.elo_rating)

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50">
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Button variant="ghost" asChild>
            <Link href="/dashboard">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Link>
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Profile Info */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-1 space-y-6"
          >
            <Card>
              <CardHeader className="text-center">
                <Avatar className="h-24 w-24 mx-auto mb-4">
                  <AvatarFallback className="text-2xl bg-gradient-to-br from-blue-500 to-purple-500 text-white">
                    {profile.username.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                
                {editing ? (
                  <div className="space-y-3">
                    <div>
                      <Label htmlFor="username" className="sr-only">Username</Label>
                      <Input
                        id="username"
                        value={newUsername}
                        onChange={(e) => setNewUsername(e.target.value)}
                        disabled={saving}
                        className="text-center font-bold"
                      />
                    </div>
                    <div className="flex gap-2 justify-center">
                      <Button
                        size="sm"
                        onClick={handleSaveProfile}
                        disabled={saving}
                      >
                        <Save className="h-3 w-3 mr-1" />
                        Save
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={handleCancelEdit}
                        disabled={saving}
                      >
                        <X className="h-3 w-3 mr-1" />
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <CardTitle className="text-2xl">{profile.username}</CardTitle>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setEditing(true)}
                      className="mt-2"
                    >
                      <Edit3 className="h-3 w-3 mr-1" />
                      Edit
                    </Button>
                  </div>
                )}
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center">
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <Trophy className="h-5 w-5 text-yellow-500" />
                    <span className="text-2xl font-bold">{profile.elo_rating}</span>
                  </div>
                  <Badge variant="secondary" className={playerRank.color}>
                    {playerRank.name}
                  </Badge>
                </div>
                
                <div className="text-center text-sm text-gray-600">
                  <div className="flex items-center justify-center gap-1 mb-1">
                    <Calendar className="h-4 w-4" />
                    <span>Member since {new Date(profile.created_at).toLocaleDateString()}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Stats Card */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Statistics
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Total Games</span>
                  <span className="font-bold">{stats.totalGames}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Wins</span>
                  <span className="font-bold text-green-600">{stats.wins}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Losses</span>
                  <span className="font-bold text-red-600">{stats.losses}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Win Rate</span>
                  <span className="font-bold">{stats.winRate.toFixed(1)}%</span>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Badges */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.5 }}
            >
              <Card>
                <CardHeader>
                  <CardTitle>Your Badges</CardTitle>
                  <CardDescription>
                    Achievements earned through debates
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {userBadges.length === 0 ? (
                    <div className="text-center py-8">
                      <Target className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                      <p className="text-gray-600">No badges earned yet</p>
                      <p className="text-sm text-gray-500">Participate in debates to earn badges!</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {userBadges.map((userBadge) => (
                        <motion.div
                          key={userBadge.id}
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: 0.1 }}
                          className="flex items-center gap-3 p-3 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg border"
                        >
                          <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-sm">
                            <Trophy className="h-6 w-6 text-yellow-500" />
                          </div>
                          <div className="flex-1">
                            <h3 className="font-semibold text-gray-900">
                              {userBadge.badges.name}
                            </h3>
                            <p className="text-sm text-gray-600">
                              {userBadge.badges.description}
                            </p>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge variant="secondary" className="text-xs">
                                x{userBadge.count}
                              </Badge>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>

            {/* Recent Games */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.5 }}
            >
              <Card>
                <CardHeader>
                  <CardTitle>Recent Games</CardTitle>
                  <CardDescription>
                    Your latest debate matches
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {recentGames.length === 0 ? (
                    <div className="text-center py-8">
                      <Trophy className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                      <p className="text-gray-600">No completed games yet</p>
                      <p className="text-sm text-gray-500">Start debating to see your match history!</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {recentGames.map((game) => (
                        <div
                          key={game.id}
                          className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                        >
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-gray-900 truncate">
                              {game.topic}
                            </p>
                            <p className="text-sm text-gray-500">
                              {new Date(game.completed_at).toLocaleDateString()}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 ml-4">
                            {game.winner_id === user.id ? (
                              <Badge className="bg-green-100 text-green-800">
                                <Crown className="h-3 w-3 mr-1" />
                                Won
                              </Badge>
                            ) : (
                              <Badge variant="secondary" className="bg-red-100 text-red-800">
                                Lost
                              </Badge>
                            )}
                            <Button variant="ghost" size="sm" asChild>
                              <Link href={`/games/${game.id}`}>
                                View
                              </Link>
                            </Button>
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
    </div>
  )
}