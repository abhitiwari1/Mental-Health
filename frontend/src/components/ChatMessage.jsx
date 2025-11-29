import React from 'react'
import { User, Bot, AlertTriangle } from 'lucide-react'

const ChatMessage = ({ message }) => {
  const isUser = message.is_user
  const isCrisis = message.crisis_level && message.crisis_level !== 'none'

  return (
    <div className={`flex gap-3 mb-6 ${isUser ? 'flex-row-reverse' : 'flex-row'} fade-in`}>
      <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
        isUser ? 'bg-blue-500' : 'bg-green-500'
      }`}>
        {isUser ? (
          <User className="w-4 h-4 text-white" />
        ) : (
          <Bot className="w-4 h-4 text-white" />
        )}
      </div>
      
      <div className={`max-w-[70%] ${isUser ? 'text-right' : 'text-left'}`}>
        <div className={`inline-block px-4 py-3 rounded-2xl ${
          isUser 
            ? 'bg-blue-500 text-white rounded-br-none' 
            : 'bg-gray-100 text-gray-800 border border-gray-200 rounded-bl-none'
        } ${isCrisis ? 'crisis-alert border-l-4 border-l-red-500' : ''}`}>
          <div className="whitespace-pre-wrap">{message.content}</div>
          
          {isCrisis && !isUser && (
            <div className="flex items-center gap-2 mt-3 p-2 bg-red-100 rounded-lg border border-red-200">
              <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0" />
              <span className="text-sm text-red-700 font-medium">
                Important support resources have been provided
              </span>
            </div>
          )}
        </div>
        
        <div className={`text-xs text-gray-500 mt-2 ${isUser ? 'text-right' : 'text-left'}`}>
          {new Date(message.timestamp).toLocaleTimeString([], { 
            hour: '2-digit', 
            minute: '2-digit' 
          })}
        </div>
      </div>
    </div>
  )
}

export default ChatMessage