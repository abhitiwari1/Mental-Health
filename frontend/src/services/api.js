import axios from 'axios'

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8000'

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 80000,
})

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor to handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export const authAPI = {
  login: (email, password) => 
    api.post('/login', { email, password }), // Fixed: send as JSON body, not params
  register: (userData) => api.post('/register', userData),
  getCurrentUser: () => api.get('/me'), // Added: get current user info
}

export const chatAPI = {
  // Thread management
  createThread: (threadData) => api.post('/threads', threadData), // Fixed: removed /chat prefix
  getUserThreads: (skip = 0, limit = 50) => api.get(`/threads?skip=${skip}&limit=${limit}`), // Fixed: uses pagination, no user_id needed
  getThread: (threadId) => api.get(`/threads/${threadId}`), // Fixed: removed /chat prefix
  updateThreadTitle: (threadId, title) => api.put(`/threads/${threadId}/title`, { title }), // Added
  deleteThread: (threadId) => api.delete(`/threads/${threadId}`), // Added
  
  // Message management
  sendMessage: (content, threadId = null) => // Fixed: threadId is optional for new threads
    api.post('/messages', { content, thread_id: threadId }), // Fixed: endpoint and parameter name
  
  // Legacy chat endpoint (if you want to keep it)
  chat: (sessionId, userText, topK = null, simThreshold = null) =>
    api.post('/chat', {
      session_id: sessionId,
      user_text: userText,
      top_k: topK,
      sim_threshold: simThreshold
    }),
  
  // Batch chat (if needed)
  batchChat: (requests) => api.post('/batch_chat', { requests }),
}

// Dashboard specific APIs - Note: These endpoints don't exist in your backend yet
// You'll need to create them in your FastAPI app
export const dashboardAPI = {
  // These would need to be implemented in your backend
  getUserStats: () => api.get('/dashboard/stats'), // Remove user_id, backend uses auth
  getWeeklyProgress: () => api.get('/dashboard/progress'), // Remove user_id
  getWellnessTips: () => api.get('/dashboard/tips'),
  
  // Alternative: Use existing health endpoint
  getHealth: () => api.get('/health'),
  
  // Database stats (if you want to expose them)
  getDatabaseStats: () => api.get('/admin/db-stats'), // You'd need to create this
}

// Health and utility APIs
export const utilityAPI = {
  health: () => api.get('/health'),
  root: () => api.get('/'),
}

export default api