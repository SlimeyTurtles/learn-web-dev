import { motion } from 'framer-motion'
import { AlertCircle, Clock } from 'lucide-react'

export function LoadingSpinner({ size = "md", className = "" }) {
  const sizeClasses = {
    sm: "w-4 h-4",
    md: "w-8 h-8", 
    lg: "w-12 h-12",
    xl: "w-16 h-16"
  }

  return (
    <motion.div
      animate={{ rotate: 360 }}
      transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
      className={`border-2 border-blue-600 border-t-transparent rounded-full ${sizeClasses[size]} ${className}`}
    />
  )
}

export function LoadingMessage({ 
  message, 
  showLongLoadingMessage = false, 
  duration = 0,
  className = "" 
}) {
  return (
    <div className={`text-center space-y-3 ${className}`}>
      <LoadingSpinner size="lg" className="mx-auto" />
      
      <div className="space-y-2">
        <p className="text-gray-700 font-medium">{message}</p>
        
        {showLongLoadingMessage && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-center gap-2 text-amber-600 text-sm"
          >
            <Clock className="w-4 h-4" />
            <span>This is taking longer than expected...</span>
          </motion.div>
        )}
        
        {duration > 0 && (
          <p className="text-xs text-gray-500">
            {Math.floor(duration / 1000)}s elapsed
          </p>
        )}
      </div>
    </div>
  )
}

export function TimeoutError({ 
  onRetry, 
  onCancel, 
  message = "The operation timed out. Please try again.",
  className = ""
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className={`text-center space-y-4 p-6 bg-red-50 border border-red-200 rounded-lg ${className}`}
    >
      <div className="flex items-center justify-center gap-2 text-red-600">
        <AlertCircle className="w-6 h-6" />
        <h3 className="font-semibold">Operation Timed Out</h3>
      </div>
      
      <p className="text-gray-700 text-sm">{message}</p>
      
      <div className="flex gap-2 justify-center">
        <button
          onClick={onRetry}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors text-sm"
        >
          Try Again
        </button>
        <button
          onClick={onCancel}
          className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 transition-colors text-sm"
        >
          Cancel
        </button>
      </div>
    </motion.div>
  )
}

export function ProgressiveLoading({ 
  isLoading, 
  message, 
  showLongLoadingMessage, 
  duration, 
  hasTimedOut,
  onRetry,
  onCancel,
  children
}) {
  if (hasTimedOut) {
    return (
      <TimeoutError 
        onRetry={onRetry}
        onCancel={onCancel}
        message="The operation took too long to complete. This might be due to network issues or high server load."
      />
    )
  }

  if (isLoading) {
    return (
      <LoadingMessage 
        message={message}
        showLongLoadingMessage={showLongLoadingMessage}
        duration={duration}
      />
    )
  }

  return children
}