import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import Header from '../components/Layout/Header'
import Footer from '../components/Layout/Footer'
import { 
  Brain, 
  MessageCircle, 
  Shield, 
  Zap, 
  Lock, 
  Users,
  Clock,
  BarChart3,
  CheckCircle,
  Star,
  Award
} from 'lucide-react'

const Features = () => {
  const [activeFeature, setActiveFeature] = useState(0)

  const features = [
    {
      icon: Brain,
      title: 'AI-Powered Conversations',
      description: 'Engage in natural, empathetic conversations with our advanced AI trained specifically for mental health support.',
      benefits: [
        '24/7 availability',
        'Non-judgmental listening',
        'Personalized responses',
        'Context-aware conversations'
      ],
      color: 'blue'
    },
    {
      icon: Shield,
      title: 'Crisis Detection & Support',
      description: 'Advanced algorithms detect crisis situations and immediately provide appropriate resources and support.',
      benefits: [
        'Real-time crisis detection',
        'Emergency resource provision',
        'Safety protocol activation',
        'Professional guidance'
      ],
      color: 'red'
    },
    {
      icon: Zap,
      title: 'Smart Mental Health Tools',
      description: 'Access a suite of evidence-based mental health tools and exercises for daily wellness.',
      benefits: [
        'Mood tracking',
        'Breathing exercises',
        'Mindfulness guides',
        'Progress insights'
      ],
      color: 'purple'
    },
    {
      icon: Lock,
      title: 'Complete Privacy & Security',
      description: 'Your conversations are encrypted and confidential. Your privacy is our highest priority.',
      benefits: [
        'End-to-end encryption',
        'Anonymous usage',
        'Data minimization',
        'Secure storage'
      ],
      color: 'green'
    },
    {
      icon: Users,
      title: 'Personalized Support',
      description: 'Get tailored mental health support that adapts to your unique needs and preferences.',
      benefits: [
        'Customized coping strategies',
        'Personal growth tracking',
        'Adaptive conversation style',
        'Individualized resources'
      ],
      color: 'orange'
    },
    {
      icon: BarChart3,
      title: 'Progress Insights',
      description: 'Track your mental health journey with detailed insights and progress analytics.',
      benefits: [
        'Mood pattern analysis',
        'Engagement metrics',
        'Wellness trends',
        'Achievement tracking'
      ],
      color: 'indigo'
    }
  ]

  const testimonials = [
    {
      name: 'Sarah M.',
      role: 'College Student',
      content: 'MindCare helped me through my anxiety during finals. Having someone to talk to 24/7 made all the difference.',
      rating: 5
    },
    {
      name: 'James L.',
      role: 'Software Engineer',
      content: 'The crisis detection feature is incredible. It recognized when I needed help and provided immediate resources.',
      rating: 5
    },
    {
      name: 'Dr. Emily Chen',
      role: 'Clinical Psychologist',
      content: 'As a mental health professional, I\'m impressed by MindCare\'s empathetic approach and safety protocols.',
      rating: 5
    }
  ]

  const getColorClasses = (color) => {
    const colors = {
      blue: 'from-blue-500 to-blue-600',
      red: 'from-red-500 to-red-600',
      purple: 'from-purple-500 to-purple-600',
      green: 'from-green-500 to-green-600',
      orange: 'from-orange-500 to-orange-600',
      indigo: 'from-indigo-500 to-indigo-600'
    }
    return colors[color] || colors.blue
  }

  // Get the current active feature data
  const activeFeatureData = features[activeFeature]
  const ActiveIcon = activeFeatureData.icon

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <Header />
      
      {/* Hero Section */}
      <section className="relative overflow-hidden py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-5xl md:text-7xl font-bold text-gray-900 mb-6">
              Powerful <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Features</span>
            </h1>
            <p className="text-xl md:text-2xl text-gray-600 mb-8 max-w-3xl mx-auto leading-relaxed">
              Discover how MindCare combines advanced AI technology with compassionate 
              mental health support to be there for you, whenever you need it.
            </p>
          </div>
        </div>
      </section>

      {/* Main Features */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 bg-green-100 text-green-800 px-4 py-2 rounded-full text-sm font-semibold mb-4">
              <Award className="w-4 h-4" />
              Everything You Need
            </div>
            <h2 className="text-4xl font-bold text-gray-900 mb-6">
              Comprehensive Mental Health Support
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              From daily check-ins to crisis support, MindCare provides a complete 
              suite of tools for your mental wellbeing.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-16">
            {features.map((feature, index) => {
              const IconComponent = feature.icon
              return (
                <div
                  key={index}
                  className={`bg-white rounded-2xl p-6 shadow-lg border border-gray-100 hover:shadow-xl transition-all duration-300 cursor-pointer ${
                    activeFeature === index ? 'ring-2 ring-blue-500' : ''
                  }`}
                  onClick={() => setActiveFeature(index)}
                >
                  <div className={`bg-gradient-to-r ${getColorClasses(feature.color)} p-3 rounded-xl w-12 h-12 flex items-center justify-center mb-4`}>
                    <IconComponent className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-3">{feature.title}</h3>
                  <p className="text-gray-600 mb-4">{feature.description}</p>
                  <ul className="space-y-2">
                    {feature.benefits.map((benefit, benefitIndex) => (
                      <li key={benefitIndex} className="flex items-center gap-2 text-sm text-gray-600">
                        <CheckCircle className="w-4 h-4 text-green-500" />
                        {benefit}
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
          </div>

          {/* Feature Detail */}
          <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-3xl p-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
              <div>
                <div className={`bg-gradient-to-r ${getColorClasses(activeFeatureData.color)} p-4 rounded-2xl w-16 h-16 flex items-center justify-center mb-6`}>
                  <ActiveIcon className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-3xl font-bold text-gray-900 mb-4">
                  {activeFeatureData.title}
                </h3>
                <p className="text-lg text-gray-600 mb-6">
                  {activeFeatureData.description}
                </p>
                <div className="grid grid-cols-2 gap-4">
                  {activeFeatureData.benefits.map((benefit, index) => (
                    <div key={index} className="flex items-center gap-3">
                      <div className={`bg-${activeFeatureData.color}-100 p-2 rounded-lg`}>
                        <CheckCircle className={`w-4 h-4 text-${activeFeatureData.color}-600`} />
                      </div>
                      <span className="text-gray-700 font-medium">{benefit}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="relative">
                <div className="bg-white rounded-2xl p-6 shadow-lg">
                  <div className="text-center">
                    <MessageCircle className="w-12 h-12 text-blue-600 mx-auto mb-4" />
                    <h4 className="text-xl font-bold text-gray-900 mb-4">
                      Ready to Experience {activeFeatureData.title}?
                    </h4>
                    <p className="text-gray-600 mb-6">
                      Start your mental health journey with MindCare today and experience 
                      the power of compassionate AI support.
                    </p>
                    <Link
                      to="/chat"
                      className="bg-gradient-to-r from-blue-500 to-purple-600 text-white px-8 py-4 rounded-2xl font-semibold text-lg hover:shadow-xl transition-all duration-300 inline-block"
                    >
                      Try It Now
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 bg-gradient-to-r from-purple-50 to-blue-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 bg-purple-100 text-purple-800 px-4 py-2 rounded-full text-sm font-semibold mb-4">
              <Star className="w-4 h-4" />
              Loved by Users
            </div>
            <h2 className="text-4xl font-bold text-gray-900 mb-6">What Users Say</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {testimonials.map((testimonial, index) => (
              <div key={index} className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
                <div className="flex items-center gap-1 mb-4">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                  ))}
                </div>
                <p className="text-gray-600 mb-6 italic">"{testimonial.content}"</p>
                <div>
                  <p className="font-semibold text-gray-900">{testimonial.name}</p>
                  <p className="text-sm text-gray-500">{testimonial.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="bg-gradient-to-r from-blue-500 to-purple-600 rounded-3xl p-12 text-white">
            <Brain className="w-16 h-16 mx-auto mb-6" />
            <h2 className="text-4xl font-bold mb-6">
              Ready to Start Your Mental Health Journey?
            </h2>
            <p className="text-xl text-blue-100 mb-8 max-w-2xl mx-auto">
              Join thousands of users who have found support, guidance, and compassion 
              through MindCare's AI-powered mental health platform.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                to="/chat"
                className="bg-white text-blue-600 px-8 py-4 rounded-2xl font-semibold text-lg hover:shadow-xl transition-all duration-300 hover:scale-105"
              >
                Start Chatting Now
              </Link>
              <Link
                to="/about"
                className="border-2 border-white text-white px-8 py-4 rounded-2xl font-semibold text-lg hover:bg-white hover:text-blue-600 transition-all duration-300"
              >
                Learn More
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  )
}

export default Features