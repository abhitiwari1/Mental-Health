// Enhanced Chat Page UI with improved layout, colors, and input box styling
// Updated to work with corrected API endpoints and ChatContext

import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useChat } from '../hooks/useChat';
import { Send, LogOut, User, Plus, MessageCircle } from 'lucide-react';

const Chat = () => {
  const { user, logout } = useAuth();
  const { 
    threads, 
    currentThread, 
    messages, 
    loading, 
    sendMessage, 
    createThread, 
    selectThread,
    loadThreads 
  } = useChat();
  
  const [newMessage, setNewMessage] = useState('');
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (user) {
      loadThreads();
    }
  }, [user]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleCreateNewThread = async () => {
    try {
      await createThread('New Conversation');
    } catch (error) {
      console.error('Error creating thread:', error);
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || loading.sending) return;

    const messageContent = newMessage.trim();
    setNewMessage('');

    try {
      await sendMessage(messageContent, currentThread?.id || null);
    } catch (error) {
      console.error('Error sending message:', error);
      alert('Failed to send message. Please try again.');
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleSelectThread = async (thread) => {
    try {
      await selectThread(thread);
    } catch (error) {
      console.error('Error selecting thread:', error);
    }
  };

  return (
    <div className="h-screen flex flex-col bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white shadow-sm px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-indigo-500 p-3 rounded-2xl shadow-md">
            <User className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-800">MindCare</h1>
            <p className="text-sm text-gray-600">Empathetic mental health support</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-700 font-medium">Hi, {user?.full_name}</span>
          <button
            onClick={logout}
            className="flex items-center gap-2 px-4 py-2 bg-red-50 hover:bg-red-100 text-red-700 rounded-lg transition"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Thread List Sidebar */}
        <div className="w-80 bg-white/70 backdrop-blur-lg border-r border-gray-200 flex flex-col">
          <div className="p-4 border-b border-gray-200">
            <button
              onClick={handleCreateNewThread}
              disabled={loading.threads}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition shadow-md"
            >
              <Plus className="w-5 h-5" />
              New Conversation
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            {loading.threads ? (
              <div className="p-4 text-center text-gray-500">Loading conversations...</div>
            ) : threads.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                <MessageCircle className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p>No conversations yet</p>
                <p className="text-sm">Start a new conversation to begin</p>
              </div>
            ) : (
              <div className="p-2">
                {threads.map((thread) => (
                  <div
                    key={thread.id}
                    onClick={() => handleSelectThread(thread)}
                    className={`p-4 rounded-xl cursor-pointer transition mb-2 ${
                      currentThread?.id === thread.id
                        ? 'bg-indigo-100 border border-indigo-300 shadow-sm'
                        : 'bg-white/50 hover:bg-white/80 border border-transparent hover:border-gray-200'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <h3 className="font-medium text-gray-800 truncate flex-1">
                        {thread.title}
                      </h3>
                      <span className="text-xs text-gray-500 ml-2 flex-shrink-0">
                        {new Date(thread.updated_at).toLocaleDateString()}
                      </span>
                    </div>
                    {thread.last_message && (
                      <p className="text-sm text-gray-600 truncate mt-1">
                        {thread.last_message.content}
                      </p>
                    )}
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-xs text-gray-500">
                        {thread.message_count} messages
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col backdrop-blur-sm bg-white/40">
          {currentThread ? (
            <>
              {/* Thread Header */}
              <div className="bg-white/80 backdrop-blur-lg border-b border-gray-200 px-6 py-4">
                <div className="max-w-4xl mx-auto flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-semibold text-gray-800">
                      {currentThread.title}
                    </h2>
                    <p className="text-sm text-gray-600">
                      Started {new Date(currentThread.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="text-sm text-gray-500">
                    {currentThread.message_count} messages
                  </div>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-6">
                {loading.messages ? (
                  <div className="h-full flex items-center justify-center">
                    <div className="text-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
                      <p className="text-gray-500 mt-2">Loading messages...</p>
                    </div>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-gray-500">
                    <div className="text-center opacity-80">
                      <div className="bg-indigo-100 p-4 rounded-2xl w-16 h-16 flex items-center justify-center mx-auto mb-4">
                        <User className="w-8 h-8 text-indigo-500" />
                      </div>
                      <h3 className="text-lg font-semibold mb-1">Start a conversation</h3>
                      <p className="text-sm">I'm here to listen and help</p>
                    </div>
                  </div>
                ) : (
                  <div className="max-w-4xl mx-auto space-y-6">
                    {messages.map((message) => (
                      <div
                        key={message.id}
                        className={`flex ${
                          message.is_user ? 'justify-end' : 'justify-start'
                        }`}
                      >
                        <div
                          className={`max-w-[70%] rounded-2xl px-4 py-3 ${
                            message.is_user
                              ? 'bg-indigo-600 text-white rounded-br-none'
                              : 'bg-white text-gray-800 rounded-bl-none shadow-sm border border-gray-100'
                          }`}
                        >
                          <div className="whitespace-pre-wrap">{message.content}</div>

                          <div
                            className={`text-xs mt-2 ${
                              message.is_user ? 'text-indigo-200' : 'text-gray-500'
                            }`}
                          >
                            {new Date(message.timestamp).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </div>

                          {/* METADATA DISPLAY FOR BOT */}
                          {!message.is_user && message.metadata && (
                            <div className="text-xs text-gray-400 mt-1 border-t pt-1 border-gray-200">
                              {message.metadata.intent && (
                                <p>Intent: {message.metadata.intent}</p>
                              )}
                              {message.metadata.similarity_score !== undefined && (
                                <p>Similarity: {Number(message.metadata.similarity_score).toFixed(2)}</p>
                              )}
                              {message.metadata.response_type && (
                                <p>Type: {message.metadata.response_type}</p>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                    <div ref={messagesEndRef} />
                  </div>
                )}
              </div>

              {/* Chat Input Box */}
              <div className="border-t border-gray-200 bg-white/70 backdrop-blur-lg p-6 shadow-inner">
                <div className="max-w-4xl mx-auto flex gap-4 items-end">
                  <textarea
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder="Type your message... (Press Enter to send)"
                    className="flex-1 px-4 py-3 border border-gray-300 rounded-2xl shadow-sm focus:ring-2 focus:ring-indigo-400 focus:border-indigo-400 resize-none bg-white backdrop-blur-md"
                    rows={2}
                    disabled={loading.sending}
                  />

                  <button
                    onClick={handleSendMessage}
                    disabled={!newMessage.trim() || loading.sending}
                    className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 text-white px-6 py-3 rounded-2xl flex items-center gap-2 shadow-lg transition"
                  >
                    <Send className="w-5 h-5" />
                    {loading.sending ? 'Sending...' : 'Send'}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-gray-500">
              <div className="text-center opacity-80">
                <div className="bg-gray-200 p-4 rounded-2xl w-16 h-16 flex items-center justify-center mx-auto mb-4 shadow-sm">
                  <MessageCircle className="w-8 h-8 text-gray-500" />
                </div>
                <h3 className="text-lg font-semibold mb-1">Select a Conversation</h3>
                <p className="text-sm">Choose a chat or start a new one</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Chat;
