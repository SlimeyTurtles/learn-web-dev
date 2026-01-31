// Badge awarding system

// Badge categories and their IDs (these should match your database)
export const BADGE_NAMES = {
  COOKING: 'Cooking!',
  BURNT: 'Burnt...',
  MAKING_STUFF_UP: "This guy's making stuff up (╯°□°)╯︵ ┻━┻",
  SLOW: 'Slow ;-;',
  QUICK_WIT: 'Quick Wit',
  DEBATE_MASTER: 'Debate Master'
}

// Award a badge to a user for a specific game
export const awardBadge = async (gameId, userId, badgeName, count = 1, supabase) => {
  try {
    // Get the badge ID by name
    const { data: badge, error: badgeError } = await supabase
      .from('badges')
      .select('id')
      .eq('name', badgeName)
      .single()

    if (badgeError || !badge) {
      console.error(`Badge "${badgeName}" not found`)
      return { error: `Badge "${badgeName}" not found` }
    }

    // Award the badge for this specific game
    const { error: awardError } = await supabase
      .from('game_badge_awards')
      .insert({
        game_id: gameId,
        user_id: userId,
        badge_id: badge.id,
        count: count
      })

    if (awardError) {
      console.error('Error awarding badge:', awardError)
      return { error: awardError.message }
    }

    // The trigger will automatically update the user_badges table
    return { success: true }
  } catch (error) {
    console.error('Error in awardBadge:', error)
    return { error: error.message }
  }
}

// Simple AI-like analysis of messages to award badges
export const analyzeMessage = (message, messageCount, timeBetweenMessages) => {
  const badges = []
  const messageText = message.toLowerCase()

  // Check for "Cooking!" badge - good arguments
  if (
    messageText.includes('evidence') ||
    messageText.includes('research') ||
    messageText.includes('studies show') ||
    messageText.includes('according to') ||
    messageText.includes('statistic') ||
    messageText.length > 200 // Long, detailed messages
  ) {
    badges.push(BADGE_NAMES.COOKING)
  }

  // Check for "Burnt..." badge - weak arguments
  if (
    messageText.includes('because i said so') ||
    messageText.includes('everyone knows') ||
    messageText.includes('obviously') ||
    messageText.includes('duh') ||
    messageText.length < 20 // Very short responses
  ) {
    badges.push(BADGE_NAMES.BURNT)
  }

  // Check for "Making stuff up" badge - suspicious claims
  if (
    messageText.includes('i heard that') ||
    messageText.includes('someone told me') ||
    messageText.includes('i think i read') ||
    messageText.includes('99% of') ||
    messageText.includes('all scientists agree') ||
    messageText.includes('fact:') ||
    /\d{2,3}% of/.test(messageText) // Suspicious specific percentages
  ) {
    badges.push(BADGE_NAMES.MAKING_STUFF_UP)
  }

  // Check for "Slow" badge - taking too long to respond
  if (timeBetweenMessages > 5 * 60 * 1000) { // More than 5 minutes
    badges.push(BADGE_NAMES.SLOW)
  }

  // Check for "Quick Wit" badge - fast responses
  if (timeBetweenMessages < 30 * 1000 && messageText.length > 50) { // Less than 30 seconds but substantial
    badges.push(BADGE_NAMES.QUICK_WIT)
  }

  return badges
}

// Award badges based on game completion
export const awardGameCompletionBadges = async (gameId, winnerId, loserId, supabase) => {
  try {
    // Get winner's game count
    const { data: winnerGames } = await supabase
      .from('games')
      .select('id')
      .eq('winner_id', winnerId)
      .eq('status', 'completed')

    // Award "Debate Master" badge for multiple wins
    if (winnerGames && winnerGames.length >= 5) {
      await awardBadge(gameId, winnerId, BADGE_NAMES.DEBATE_MASTER, 1, supabase)
    }

    return { success: true }
  } catch (error) {
    console.error('Error awarding game completion badges:', error)
    return { error: error.message }
  }
}

// Process messages in a game and award appropriate badges
export const processGameMessages = async (gameId, supabase) => {
  try {
    // Get all messages for this game
    const { data: messages, error } = await supabase
      .from('game_messages')
      .select('*')
      .eq('game_id', gameId)
      .order('created_at', { ascending: true })

    if (error) throw error

    const userMessageTimes = {}
    
    for (let i = 0; i < messages.length; i++) {
      const message = messages[i]
      const userId = message.user_id
      
      // Calculate time between messages for this user
      let timeBetweenMessages = 0
      if (userMessageTimes[userId]) {
        timeBetweenMessages = new Date(message.created_at) - userMessageTimes[userId]
      }
      userMessageTimes[userId] = new Date(message.created_at)

      // Analyze the message and award badges
      const badges = analyzeMessage(message.message, i + 1, timeBetweenMessages)
      
      for (const badgeName of badges) {
        await awardBadge(gameId, userId, badgeName, 1, supabase)
      }
    }

    return { success: true }
  } catch (error) {
    console.error('Error processing game messages:', error)
    return { error: error.message }
  }
}