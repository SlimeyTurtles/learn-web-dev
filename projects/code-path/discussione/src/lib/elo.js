// Elo rating calculation utilities

// K-factor determines how much ratings change after each game
// Higher K-factor = more volatile ratings
const K_FACTOR = 32

// Calculate expected score for player A against player B
const getExpectedScore = (ratingA, ratingB) => {
  return 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400))
}

// Calculate new Elo rating after a game
// actualScore: 1 for win, 0.5 for draw, 0 for loss
export const calculateNewRating = (currentRating, opponentRating, actualScore) => {
  const expectedScore = getExpectedScore(currentRating, opponentRating)
  const newRating = currentRating + K_FACTOR * (actualScore - expectedScore)
  
  // Round to nearest integer and ensure minimum rating of 800
  return Math.max(800, Math.round(newRating))
}

// Update ratings for both players after a game
export const updatePlayerRatings = async (winnerId, loserId, supabase) => {
  try {
    console.log('Updating Elo ratings for:', { winnerId, loserId })
    
    // Get current ratings
    const { data: profiles, error: fetchError } = await supabase
      .from('profiles')
      .select('id, elo_rating')
      .in('id', [winnerId, loserId])

    console.log('Fetched profiles:', { profiles, fetchError })

    if (fetchError) {
      console.error('Error fetching profiles:', fetchError)
      throw fetchError
    }

    if (!profiles || profiles.length !== 2) {
      throw new Error(`Expected 2 profiles, got ${profiles?.length || 0}`)
    }

    const winner = profiles.find(p => p.id === winnerId)
    const loser = profiles.find(p => p.id === loserId)

    if (!winner || !loser) {
      throw new Error(`Missing profiles - winner: ${!!winner}, loser: ${!!loser}`)
    }

    console.log('Current ratings:', {
      winner: { id: winnerId, rating: winner.elo_rating },
      loser: { id: loserId, rating: loser.elo_rating }
    })

    // Calculate new ratings
    const newWinnerRating = calculateNewRating(winner.elo_rating, loser.elo_rating, 1)
    const newLoserRating = calculateNewRating(loser.elo_rating, winner.elo_rating, 0)

    console.log('New ratings calculated:', {
      winner: { old: winner.elo_rating, new: newWinnerRating },
      loser: { old: loser.elo_rating, new: newLoserRating }
    })

    // Update ratings in database
    const { data: updatedData, error: updateError } = await supabase
      .from('profiles')
      .upsert([
        { id: winnerId, elo_rating: newWinnerRating },
        { id: loserId, elo_rating: newLoserRating }
      ])
      .select()

    console.log('Database update result:', { updatedData, updateError })

    if (updateError) {
      console.error('Database update error:', {
        message: updateError.message,
        details: updateError.details,
        hint: updateError.hint,
        code: updateError.code
      })
      throw updateError
    }

    const result = {
      winner: { id: winnerId, oldRating: winner.elo_rating, newRating: newWinnerRating },
      loser: { id: loserId, oldRating: loser.elo_rating, newRating: newLoserRating }
    }

    console.log('Elo update successful:', result)
    return result

  } catch (error) {
    console.error('Error updating player ratings:', {
      message: error.message,
      stack: error.stack,
      winnerId,
      loserId,
      errorType: typeof error,
      errorKeys: Object.keys(error)
    })
    throw error
  }
}

// Get player's rank based on their Elo rating
export const getPlayerRank = (rating) => {
  if (rating >= 2000) return { name: 'Grandmaster', color: 'text-purple-600' }
  if (rating >= 1800) return { name: 'Master', color: 'text-blue-600' }
  if (rating >= 1600) return { name: 'Expert', color: 'text-green-600' }
  if (rating >= 1400) return { name: 'Advanced', color: 'text-yellow-600' }
  if (rating >= 1200) return { name: 'Intermediate', color: 'text-orange-600' }
  return { name: 'Beginner', color: 'text-gray-600' }
}

// Calculate rating change preview (useful for showing expected rating changes)
export const calculateRatingChange = (playerRating, opponentRating, isWin) => {
  const actualScore = isWin ? 1 : 0
  const newRating = calculateNewRating(playerRating, opponentRating, actualScore)
  return newRating - playerRating
}