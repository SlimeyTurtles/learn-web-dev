// Timeout and loading state utilities

export const TIMEOUTS = {
  QUICK: 5000,    // 5 seconds - for simple operations
  MEDIUM: 15000,  // 15 seconds - for database operations
  LONG: 30000,    // 30 seconds - for complex operations
  VERY_LONG: 60000 // 60 seconds - for very complex operations
}

export const LOADING_MESSAGES = {
  CREATING_GAME: 'Creating your debate room...',
  JOINING_GAME: 'Joining the debate...',
  LOADING_DATA: 'Loading data...',
  SIGNING_IN: 'Signing you in...',
  SIGNING_UP: 'Creating your account...',
  UPDATING_PROFILE: 'Updating your profile...',
  SENDING_MESSAGE: 'Sending message...',
  PROCESSING: 'Processing...'
}

export const withTimeout = async (promise, timeoutMs, timeoutMessage = 'Operation timed out') => {
  const timeoutPromise = new Promise((_, reject) => {
    setTimeout(() => reject(new Error(timeoutMessage)), timeoutMs)
  })

  return Promise.race([promise, timeoutPromise])
}

export class LoadingState {
  constructor() {
    this.isLoading = false
    this.message = ''
    this.startTime = null
    this.longLoadingThreshold = 8000 // 8 seconds
    this.showLongLoadingMessage = false
  }

  start(message = LOADING_MESSAGES.PROCESSING) {
    this.isLoading = true
    this.message = message
    this.startTime = Date.now()
    this.showLongLoadingMessage = false
    
    // Set timer for long loading message
    this.longLoadingTimer = setTimeout(() => {
      if (this.isLoading) {
        this.showLongLoadingMessage = true
      }
    }, this.longLoadingThreshold)
  }

  stop() {
    this.isLoading = false
    this.message = ''
    this.startTime = null
    this.showLongLoadingMessage = false
    
    if (this.longLoadingTimer) {
      clearTimeout(this.longLoadingTimer)
      this.longLoadingTimer = null
    }
  }

  getDuration() {
    return this.startTime ? Date.now() - this.startTime : 0
  }
}

export const createLoadingWrapper = (asyncFn, timeoutMs = TIMEOUTS.MEDIUM, loadingMessage = LOADING_MESSAGES.PROCESSING) => {
  return async (...args) => {
    const loadingState = new LoadingState()
    loadingState.start(loadingMessage)

    try {
      const result = await withTimeout(
        asyncFn(...args), 
        timeoutMs, 
        `Operation timed out after ${timeoutMs / 1000} seconds`
      )
      return { success: true, data: result, loadingState }
    } catch (error) {
      return { 
        success: false, 
        error: error.message || 'An unexpected error occurred',
        isTimeout: error.message?.includes('timed out'),
        loadingState 
      }
    } finally {
      loadingState.stop()
    }
  }
}