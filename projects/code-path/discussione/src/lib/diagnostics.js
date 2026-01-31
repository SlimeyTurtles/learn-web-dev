import { supabase } from './supabase'

export const runDiagnostics = async () => {
  console.log('🔍 Running Supabase Diagnostics...')
  
  try {
    // Test 1: Basic connection
    console.log('1. Testing basic connection...')
    const { data: connectionTest, error: connectionError } = await supabase
      .from('profiles')
      .select('count')
      .limit(1)
    
    if (connectionError) {
      console.error('❌ Connection failed:', connectionError)
      return false
    }
    console.log('✅ Basic connection works')

    // Test 2: Check if tables exist
    console.log('2. Checking table structure...')
    const tables = ['profiles', 'games', 'game_participants', 'badges']
    
    for (const table of tables) {
      const { error } = await supabase
        .from(table)
        .select('*')
        .limit(1)
      
      if (error) {
        console.error(`❌ Table "${table}" error:`, error)
        if (error.code === '42P01') {
          console.error(`💡 Table "${table}" doesn't exist. Run database-schema.sql in Supabase dashboard.`)
        }
      } else {
        console.log(`✅ Table "${table}" exists`)
      }
    }

    // Test 3: Check auth status
    console.log('3. Checking authentication...')
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError) {
      console.error('❌ Auth error:', authError)
    } else if (user) {
      console.log('✅ User authenticated:', user.email)
    } else {
      console.log('ℹ️ No user logged in')
    }

    // Test 4: Check real-time connection
    console.log('4. Testing real-time connection...')
    const channel = supabase.channel('diagnostic-test', {
      config: {
        broadcast: { self: true }
      }
    })
    
    const connectionPromise = new Promise((resolve) => {
      channel.subscribe((status, err) => {
        console.log('Diagnostic channel status:', status, err)
        
        if (status === 'SUBSCRIBED') {
          console.log('✅ Real-time connection works')
          resolve(true)
        } else if (status === 'CHANNEL_ERROR') {
          console.error('❌ Real-time connection failed:', err)
          resolve(false)
        } else if (status === 'TIMED_OUT') {
          console.error('❌ Real-time connection timed out')
          resolve(false)
        }
      })
    })

    const result = await Promise.race([
      connectionPromise,
      new Promise(resolve => setTimeout(() => resolve(false), 10000))
    ])

    channel.unsubscribe()

    if (!result) {
      console.error('❌ Real-time connection timeout after 10 seconds')
      console.log('💡 Check if Database Replication is enabled in Supabase dashboard')
    }

    // Test 5: Check specific table replication
    console.log('5. Testing table-specific subscriptions...')
    
    const testTables = ['games', 'game_messages', 'game_participants']
    
    for (const table of testTables) {
      const testChannel = supabase
        .channel(`test-${table}`)
        .on('postgres_changes', {
          event: '*',
          schema: 'public', 
          table: table
        }, () => {})
        .subscribe((status, err) => {
          if (status === 'SUBSCRIBED') {
            console.log(`✅ ${table} replication enabled`)
          } else if (status === 'CHANNEL_ERROR') {
            console.error(`❌ ${table} replication failed:`, err)
            console.log(`💡 Enable "${table}" in Database → Replication`)
          }
        })
      
      // Clean up after test
      setTimeout(() => testChannel.unsubscribe(), 2000)
    }

    console.log('🏁 Diagnostics complete')
    return true

  } catch (error) {
    console.error('❌ Diagnostic error:', error)
    return false
  }
}

export const checkGameJoinIssues = async (gameId) => {
  console.log(`🎮 Diagnosing game join issues for game: ${gameId}`)
  
  try {
    // Check if game exists and is joinable
    const { data: game, error: gameError } = await supabase
      .from('games')
      .select(`
        *,
        game_participants (
          user_id,
          profiles (username)
        )
      `)
      .eq('id', gameId)
      .single()

    if (gameError) {
      console.error('❌ Game query error:', gameError)
      return
    }

    console.log('Game data:', game)
    console.log('Participants:', game.game_participants.length)
    console.log('Status:', game.status)

    if (game.game_participants.length >= 2) {
      console.log('❌ Game is full')
    } else if (game.status !== 'waiting') {
      console.log('❌ Game is not in waiting status')
    } else {
      console.log('✅ Game should be joinable')
    }

  } catch (error) {
    console.error('❌ Game diagnostic error:', error)
  }
}