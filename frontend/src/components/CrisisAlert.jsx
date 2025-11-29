import React from 'react'
import { AlertTriangle, Phone, MessageCircle, Shield } from 'lucide-react'

const CrisisAlert = ({ level = 'medium', onClose }) => {
  const crisisConfig = {
    high: {
      title: 'Immediate Support Needed',
      color: 'red',
      resources: [
        { icon: Phone, text: 'National Suicide Prevention Lifeline: 1-800-273-8255' },
        { icon: MessageCircle, text: 'Crisis Text Line: Text HOME to 741741' },
        { icon: Shield, text: 'Emergency Services: 911' }
      ]
    },
    medium: {
      title: 'Professional Support Recommended',
      color: 'orange',
      resources: [
        { icon: Phone, text: 'Mental Health America: 1-800-273-TALK' },
        { icon: MessageCircle, text: 'SAMHSA Helpline: 1-800-662-4357' },
        { icon: Shield, text: 'Your local mental health crisis team' }
      ]
    },
    low: {
      title: 'Support Resources Available',
      color: 'blue',
      resources: [
        { icon: Phone, text: 'Talk to a trusted friend or family member' },
        { icon: MessageCircle, text: 'Consider speaking with a therapist' },
        { icon: Shield, text: 'Practice self-care and grounding techniques' }
      ]
    }
  }

  const config = crisisConfig[level] || crisisConfig.medium

  return (
    <div className={`border-l-4 border-${config.color}-500 bg-${config.color}-50 p-4 rounded-r-lg mb-6 fade-in`}>
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-3 flex-1">
          <AlertTriangle className={`w-5 h-5 text-${config.color}-600 mt-0.5 flex-shrink-0`} />
          <div className="flex-1">
            <h4 className={`font-semibold text-${config.color}-800 mb-2`}>
              {config.title}
            </h4>
            <div className="space-y-2">
              {config.resources.map((resource, index) => (
                <div key={index} className="flex items-center gap-2 text-sm">
                  <resource.icon className={`w-4 h-4 text-${config.color}-600`} />
                  <span className={`text-${config.color}-700`}>{resource.text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className={`text-${config.color}-500 hover:text-${config.color}-700 transition-colors`}
          >
            ✕
          </button>
        )}
      </div>
      <div className={`mt-3 text-xs text-${config.color}-600 italic`}>
        Remember: You are not alone, and seeking help is a sign of strength.
      </div>
    </div>
  )
}

export default CrisisAlert