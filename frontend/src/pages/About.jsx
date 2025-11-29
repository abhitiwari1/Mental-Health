import React from 'react'
import { Link } from 'react-router-dom'
import Header from '../components/Layout/Header'
import Footer from '../components/Layout/Footer'
import { 
  Brain, 
  Heart, 
  Shield, 
  Users, 
  Target, 
  Award,
  Globe,
  Lock,
  Zap
} from 'lucide-react'

const About = () => {
  const team = [
    {
      name: 'AI Technology',
      role: 'Advanced Mental Health Support',
      description: 'Powered by state-of-the-art language models trained specifically for mental health conversations',
      icon: Brain
    },
    {
      name: 'Clinical Experts',
      role: 'Professional Guidance',
      description: 'Developed with insights from licensed mental health professionals and therapists',
      icon: Users
    },
    {
      name: 'Safety First',
      role: 'Crisis Detection',
      description: 'Advanced algorithms to detect crisis situations and provide immediate resources',
      icon: Shield
    }
  ]

  const values = [
    {
      icon: Heart,
      title: 'Compassion',
      description: 'Every interaction is handled with empathy, care, and understanding'
    },
    {
      icon: Lock,
      title: 'Privacy',
      description: 'Your conversations are encrypted and confidential. Your trust is our priority'
    },
    {
      icon: Globe,
      title: 'Accessibility',
      description: 'Mental health support should be available to everyone, everywhere'
    },
    {
      icon: Zap,
      title: 'Innovation',
      description: 'Continuously improving our technology to better serve your mental health needs'
    }
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <Header />
      
      {/* Hero Section */}
      <section className="relative overflow-hidden py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-5xl md:text-7xl font-bold text-gray-900 mb-6">
              About <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">MindCare</span>
            </h1>
            <p className="text-xl md:text-2xl text-gray-600 mb-8 max-w-3xl mx-auto leading-relaxed">
              Revolutionizing mental health support through compassionate AI technology, 
              making professional-level care accessible to everyone.
            </p>
          </div>
        </div>
      </section>

      {/* Mission Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 bg-blue-100 text-blue-800 px-4 py-2 rounded-full text-sm font-semibold mb-4">
              <Target className="w-4 h-4" />
              Our Mission
            </div>
            <h2 className="text-4xl font-bold text-gray-900 mb-6">
              Making Mental Health Support Accessible
            </h2>
            <p className="text-xl text-gray-600 max-w-4xl mx-auto">
              We believe that everyone deserves access to mental health support, regardless of 
              their location, schedule, or financial situation. MindCare bridges the gap between 
              technology and compassionate care.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {team.map((member, index) => {
              const Icon = member.icon
              return (
                <div key={index} className="text-center group">
                  <div className="bg-gradient-to-br from-blue-500 to-purple-600 p-1 rounded-2xl inline-block mb-6 group-hover:scale-110 transition-transform duration-300">
                    <div className="bg-white p-4 rounded-xl">
                      <Icon className="w-8 h-8 text-blue-600" />
                    </div>
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">{member.name}</h3>
                  <p className="text-blue-600 font-semibold mb-4">{member.role}</p>
                  <p className="text-gray-600">{member.description}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Values Section */}
      <section className="py-20 bg-gradient-to-r from-blue-50 to-purple-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 bg-purple-100 text-purple-800 px-4 py-2 rounded-full text-sm font-semibold mb-4">
              <Award className="w-4 h-4" />
              Our Values
            </div>
            <h2 className="text-4xl font-bold text-gray-900 mb-6">What Guides Us</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {values.map((value, index) => {
              const Icon = value.icon
              return (
                <div key={index} className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100 hover:shadow-xl transition-all duration-300 group">
                  <div className="bg-gradient-to-r from-blue-500 to-purple-600 p-3 rounded-xl w-12 h-12 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-3">{value.title}</h3>
                  <p className="text-gray-600 leading-relaxed">{value.description}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Impact Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-4xl font-bold text-gray-900 mb-6">
                The Future of Mental Health Support
              </h2>
              <p className="text-lg text-gray-600 mb-6 leading-relaxed">
                MindCare represents a new era in mental health technology. By combining 
                advanced AI with human-centered design, we're creating a platform that 
                understands, empathizes, and supports you through life's challenges.
              </p>
              <p className="text-lg text-gray-600 mb-8 leading-relaxed">
                Our technology is constantly learning and improving, ensuring that we 
                provide the most effective and compassionate support possible.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <Link
                  to="/features"
                  className="bg-gradient-to-r from-blue-500 to-purple-600 text-white px-8 py-4 rounded-2xl font-semibold text-lg hover:shadow-xl transition-all duration-300 text-center"
                >
                  Explore Features
                </Link>
                <Link
                  to="/chat"
                  className="border-2 border-blue-500 text-blue-600 px-8 py-4 rounded-2xl font-semibold text-lg hover:bg-blue-50 transition-all duration-300 text-center"
                >
                  Try MindCare
                </Link>
              </div>
            </div>
            <div className="relative">
              <div className="bg-gradient-to-br from-blue-500 to-purple-600 rounded-3xl p-8 text-white">
                <div className="text-center">
                  <Brain className="w-16 h-16 mx-auto mb-6" />
                  <h3 className="text-2xl font-bold mb-4">Always Here for You</h3>
                  <p className="text-blue-100 text-lg">
                    24/7 mental health support, crisis detection, and personalized 
                    guidance whenever you need it.
                  </p>
                </div>
              </div>
              
              {/* Floating elements */}
              <div className="absolute -top-4 -right-4 bg-yellow-400 text-yellow-900 px-4 py-2 rounded-full font-semibold text-sm transform rotate-12">
                🤝 Compassionate
              </div>
              <div className="absolute -bottom-4 -left-4 bg-green-400 text-green-900 px-4 py-2 rounded-full font-semibold text-sm transform -rotate-12">
                🔒 Private
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  )
}

export default About