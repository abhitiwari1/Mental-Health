import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useChat } from '../hooks/useChat'
import Header from '../components/Layout/Header'
import Footer from '../components/Layout/Footer'
import { AnxietyGames } from '../components/games/anxiety-games'
import LoadingSpinner from '../components/LoadingSpinner'
import { 
  Brain, 
  MessageCircle, 
  BarChart3, 
  Calendar, 
  TrendingUp, 
  Users, 
  Shield,
  Heart,
  Clock,
  ArrowRight,
  Star
} from 'lucide-react'

const Dashboard = () => {
  const { user } = useAuth()
  const { threads, loadThreads, loading } = useChat()
  const navigate = useNavigate()
  const [stats, setStats] = useState({
    totalMessages: 0,
    activeThreads: 0,
    crisisDetected: 0,
    weeklyUsage: 0
  })

  useEffect(() => {
    loadThreads()
  }, [])

  useEffect(() => {
    if (threads.length > 0) {
      const totalMessages = threads.reduce((sum, thread) => sum + thread.message_count, 0)
      const crisisDetected = threads.filter(thread => thread.crisis_detected).length
      
      setStats({
        totalMessages,
        activeThreads: threads.length,
        crisisDetected,
        weeklyUsage: Math.min(totalMessages * 2, 100) // Mock data
      })
    }
  }, [threads])

  const recentThreads = threads.slice(0, 3)
  const mentalHealthTips = [
    {
      title: "Practice Mindfulness",
      description: "Take 5 minutes daily to focus on your breathing and be present in the moment",
      icon: Brain
    },
    {
      title: "Stay Connected",
      description: "Reach out to friends and family regularly for social support",
      icon: Users
    },
    {
      title: "Physical Activity",
      description: "Even a short walk can significantly improve your mood and reduce stress",
      icon: TrendingUp
    }
  ]

  if (loading.threads) {
    return <LoadingSpinner />
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <Header />
      
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="text-center">
            <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-6">
              Welcome back,{' '}
              <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                {user?.full_name || 'Friend'}
              </span>
            </h1>
            <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
              Your mental wellbeing journey continues. How are you feeling today?
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button
                onClick={() => navigate('/chat')}
                className="bg-gradient-to-r from-blue-500 to-purple-600 text-white px-8 py-4 rounded-2xl font-semibold text-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 flex items-center justify-center gap-3"
              >
                <MessageCircle className="w-6 h-6" />
                Start New Conversation
              </button>
              <button
                onClick={() => navigate('/chat')}
                className="border-2 border-blue-500 text-blue-600 px-8 py-4 rounded-2xl font-semibold text-lg hover:bg-blue-50 transition-all duration-300 flex items-center justify-center gap-3"
              >
                <Clock className="w-6 h-6" />
                Continue Chatting
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100 hover:shadow-xl transition-shadow duration-300">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-blue-100 rounded-xl">
                <MessageCircle className="w-6 h-6 text-blue-600" />
              </div>
              <span className="text-2xl font-bold text-gray-900">{stats.totalMessages}</span>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Total Messages</h3>
            <p className="text-gray-600 text-sm">Your conversations with MindCare</p>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100 hover:shadow-xl transition-shadow duration-300">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-green-100 rounded-xl">
                <BarChart3 className="w-6 h-6 text-green-600" />
              </div>
              <span className="text-2xl font-bold text-gray-900">{stats.activeThreads}</span>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Active Conversations</h3>
            <p className="text-gray-600 text-sm">Ongoing discussions</p>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100 hover:shadow-xl transition-shadow duration-300">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-red-100 rounded-xl">
                <Shield className="w-6 h-6 text-red-600" />
              </div>
              <span className="text-2xl font-bold text-gray-900">{stats.crisisDetected}</span>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Crisis Support</h3>
            <p className="text-gray-600 text-sm">Times we provided urgent help</p>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100 hover:shadow-xl transition-shadow duration-300">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-purple-100 rounded-xl">
                <TrendingUp className="w-6 h-6 text-purple-600" />
              </div>
              <span className="text-2xl font-bold text-gray-900">{stats.weeklyUsage}%</span>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Weekly Progress</h3>
            <p className="text-gray-600 text-sm">Your engagement level</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Recent Conversations */}
          <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Recent Conversations</h2>
              <Link 
                to="/chat" 
                className="text-blue-600 hover:text-blue-700 font-semibold flex items-center gap-2"
              >
                View All <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            
            {recentThreads.length > 0 ? (
              <div className="space-y-4">
                {recentThreads.map((thread) => (
                  <div
                    key={thread.id}
                    onClick={() => navigate('/chat')}
                    className="p-4 border border-gray-200 rounded-xl hover:border-blue-300 hover:bg-blue-50 cursor-pointer transition-all duration-200"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-semibold text-gray-900 truncate">{thread.title}</h3>
                      {thread.crisis_detected && (
                        <Shield className="w-4 h-4 text-red-500" />
                      )}
                    </div>
                    <div className="flex items-center justify-between text-sm text-gray-600">
                      <span>{thread.message_count} messages</span>
                      <span>{new Date(thread.updated_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <MessageCircle className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500 mb-4">No conversations yet</p>
                <button
                  onClick={() => navigate('/chat')}
                  className="bg-blue-500 text-white px-6 py-2 rounded-lg hover:bg-blue-600 transition-colors"
                >
                  Start Your First Conversation
                </button>
              </div>
            )}
          </div>

          {/* Mental Health Tips */}
          <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-green-100 rounded-lg">
                <Heart className="w-6 h-6 text-green-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900">Wellness Tips</h2>
            </div>
            
            <div className="space-y-4">
              {mentalHealthTips.map((tip, index) => {
                const Icon = tip.icon
                return (
                  <div
                    key={index}
                    className="p-4 bg-gradient-to-r from-green-50 to-blue-50 rounded-xl border border-green-100"
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <Icon className="w-5 h-5 text-green-600" />
                      <h3 className="font-semibold text-gray-900">{tip.title}</h3>
                    </div>
                    <p className="text-gray-600 text-sm">{tip.description}</p>
                  </div>
                )
              })}
            </div>

            <div className="mt-6 p-4 bg-yellow-50 rounded-xl border border-yellow-200">
              <div className="flex items-center gap-2 mb-2">
                <Star className="w-4 h-4 text-yellow-600" />
                <span className="font-semibold text-yellow-800">Daily Reminder</span>
              </div>
              <p className="text-yellow-700 text-sm">
                Your mental health is important. Take time for self-care today.
              </p>
            </div>
          </div>
        </div>
      </section>
      <AnxietyGames />
      <Footer />
    </div>
  )
}

export default Dashboard