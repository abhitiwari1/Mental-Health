import { useState, useContext, createContext } from 'react'
import { chatAPI } from '../services/api'
import { useAuth } from './useAuth'

const ChatContext = createContext()

export const useChat = () => {
  const context = useContext(ChatContext)
  if (!context) {
    throw new Error('useChat must be used within a ChatProvider')
  }
  return context
}

export const ChatProvider = ({ children }) => {
  const { user } = useAuth()
  const [threads, setThreads] = useState([])
  const [currentThread, setCurrentThread] = useState(null)
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState({
    threads: false,
    messages: false,
    sending: false
  })

  const loadThreads = async (skip = 0, limit = 50) => {
    if (!user) return
    
    setLoading(prev => ({ ...prev, threads: true }))
    try {
      const response = await chatAPI.getUserThreads(skip, limit)
      setThreads(response.data)
    } catch (error) {
      console.error('Error loading threads:', error)
      // For demo purposes, create mock data if API fails
      setThreads([])
    } finally {
      setLoading(prev => ({ ...prev, threads: false }))
    }
  }

  const loadThread = async (threadId) => {
    if (!user || !threadId) return
    
    setLoading(prev => ({ ...prev, messages: true }))
    try {
      const response = await chatAPI.getThread(threadId)
      const threadData = response.data
      setCurrentThread(threadData)
      setMessages(threadData.messages || [])
      return threadData
    } catch (error) {
      console.error('Error loading thread:', error)
      throw error
    } finally {
      setLoading(prev => ({ ...prev, messages: false }))
    }
  }

  const createThread = async (title = 'New Conversation') => {
    if (!user) return
    
    try {
      const threadData = {
        title,
        metadata: {} // Optional metadata
      }
      
      const response = await chatAPI.createThread(threadData)
      const newThread = response.data
      
      setThreads(prev => [newThread, ...prev])
      setCurrentThread(newThread)
      setMessages([])
      
      return newThread
    } catch (error) {
      console.error('Error creating thread:', error)
      // For demo, create a mock thread
      const mockThread = {
        id: `mock-${Date.now()}`,
        title,
        user_id: user.id,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        message_count: 0,
        last_message: null
      }
      setThreads(prev => [mockThread, ...prev])
      setCurrentThread(mockThread)
      setMessages([])
      return mockThread
    }
  }

  const selectThread = async (thread) => {
    setCurrentThread(thread)
    await loadThread(thread.id)
  }

  const sendMessage = async (content, threadId = null) => {
    if (!user) return null
    
    setLoading(prev => ({ ...prev, sending: true }))

    // Optimistically add user message
    const tempUserMessage = {
      id: `temp-${Date.now()}`,
      content,
      is_user: true,
      timestamp: new Date().toISOString(),
      thread_id: threadId || currentThread?.id
    }

    setMessages(prev => [...prev, tempUserMessage])

    try {
      // Send to API - threadId is optional, creates new thread if null
      const response = await chatAPI.sendMessage(content, threadId)
      const { thread_id, user_message_id, ai_message_id, response: chatResponse } = response.data

      // Create proper message objects
      const userMessage = {
        id: user_message_id,
        content,
        is_user: true,
        timestamp: new Date().toISOString(),
        thread_id: thread_id
      }

      const botMessage = {
        id: ai_message_id,
        content: chatResponse.answer || "I'm here to help.",
        is_user: false,
        timestamp: new Date().toISOString(),
        thread_id: thread_id,
        metadata: {
          response_type: chatResponse.type,
          intent: chatResponse.intent,
          similarity_score: chatResponse.score
        }
      }

      // Replace temp message and add bot response
      setMessages(prev => [
        ...prev.filter(msg => msg.id !== tempUserMessage.id),
        userMessage,
        botMessage
      ])

      // If this created a new thread, update current thread and reload thread list
      if (!threadId) {
        const newThread = await loadThread(thread_id)
        setCurrentThread(newThread)
        await loadThreads() // Reload threads list to show new thread
      } else {
        // Update current thread's last message and timestamp
        if (currentThread) {
          setCurrentThread(prev => ({
            ...prev,
            updated_at: new Date().toISOString(),
            last_message: botMessage
          }))
        }
        await loadThreads() // Refresh threads to update counts and order
      }

      return botMessage
    } catch (error) {
      console.error('Error sending message:', error)
      
      // Create mock bot response for demo
      const mockBotMessage = {
        id: `bot-${Date.now()}`,
        content: "I'm here to listen and support you. I understand this is important to you. Could you tell me more about what you're experiencing?",
        is_user: false,
        timestamp: new Date().toISOString(),
        thread_id: threadId || currentThread?.id,
        metadata: {
          response_type: 'fallback',
          intent: 'support',
          similarity_score: null
        }
      }
      
      // Replace temp message with permanent user message and add bot response
      setMessages(prev => [
        ...prev.filter(msg => msg.id !== tempUserMessage.id),
        {
          ...tempUserMessage,
          id: `user-${Date.now()}`
        },
        mockBotMessage
      ])

      // If no thread exists, create a mock one
      if (!threadId && !currentThread) {
        const mockThread = {
          id: `mock-thread-${Date.now()}`,
          title: content.slice(0, 50) + (content.length > 50 ? '...' : ''),
          user_id: user.id,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          message_count: 2,
          last_message: mockBotMessage
        }
        setCurrentThread(mockThread)
        setThreads(prev => [mockThread, ...prev])
      }

      await loadThreads()
      return mockBotMessage
    } finally {
      setLoading(prev => ({ ...prev, sending: false }))
    }
  }

  const updateThreadTitle = async (threadId, title) => {
    try {
      await chatAPI.updateThreadTitle(threadId, title)
      
      // Update local state
      setThreads(prev => prev.map(thread => 
        thread.id === threadId ? { ...thread, title } : thread
      ))
      
      if (currentThread?.id === threadId) {
        setCurrentThread(prev => ({ ...prev, title }))
      }
    } catch (error) {
      console.error('Error updating thread title:', error)
      throw error
    }
  }

  const deleteThread = async (threadId) => {
    try {
      await chatAPI.deleteThread(threadId)
      
      // Update local state
      setThreads(prev => prev.filter(thread => thread.id !== threadId))
      
      if (currentThread?.id === threadId) {
        setCurrentThread(null)
        setMessages([])
      }
    } catch (error) {
      console.error('Error deleting thread:', error)
      throw error
    }
  }

  const clearCurrentThread = () => {
    setCurrentThread(null)
    setMessages([])
  }

  const value = {
    // State
    threads,
    currentThread,
    messages,
    loading,
    
    // Actions
    sendMessage,
    createThread,
    selectThread,
    loadThreads,
    loadThread,
    updateThreadTitle,
    deleteThread,
    clearCurrentThread
  }

  return (
    <ChatContext.Provider value={value}>
      {children}
    </ChatContext.Provider>
  )
}