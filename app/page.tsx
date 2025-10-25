'use client'

import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { SendHorizontal, Loader2 } from 'lucide-react'

interface Message {
  id: string
  type: 'user' | 'agent'
  content: string
  timestamp: number
  metadata?: {
    processing_time: string
    knowledge_base_used: boolean
    conversation_maintained: boolean
    confidence?: number
    sources?: string[]
  }
}

interface AgentResponse {
  response: string
  confidence: number
  sources: string[]
  metadata: {
    processing_time: string
    knowledge_base_used: boolean
    conversation_maintained: boolean
  }
}

export default function HomePage() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!input.trim()) return

    // Add user message
    const userMessage: Message = {
      id: Date.now().toString(),
      type: 'user',
      content: input,
      timestamp: Date.now(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInput('')
    setLoading(true)

    try {
      // Call AI Agent API
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: input,
          agent_id: '68fd637071c6b27d6c8eb905',
        }),
      })

      const data = await response.json()

      // Parse agent response
      let agentContent = 'Unable to process your question. Please try again.'
      let metadata: Message['metadata'] = {
        processing_time: 'Unknown',
        knowledge_base_used: false,
        conversation_maintained: false,
      }

      if (data.success && data.response) {
        const parsedResponse = data.response
        agentContent =
          typeof parsedResponse === 'string'
            ? parsedResponse
            : parsedResponse.response || agentContent

        if (typeof parsedResponse === 'object' && parsedResponse.metadata) {
          metadata = {
            processing_time:
              parsedResponse.metadata.processing_time || 'Unknown',
            knowledge_base_used:
              parsedResponse.metadata.knowledge_base_used || false,
            conversation_maintained:
              parsedResponse.metadata.conversation_maintained || false,
            confidence: parsedResponse.confidence,
            sources: parsedResponse.sources,
          }
        }
      }

      // Add agent message
      const agentMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'agent',
        content: agentContent,
        timestamp: Date.now(),
        metadata,
      }

      setMessages((prev) => [...prev, agentMessage])
    } catch (error) {
      console.error('Error calling agent:', error)
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'agent',
        content:
          'Error processing your question. Please try again later.',
        timestamp: Date.now(),
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Header */}
      <div className="border-b border-gray-200 bg-white px-4 py-6 sm:py-8">
        <div className="max-w-2xl mx-auto">
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 text-center">
            Ask Lyzr
          </h1>
          <p className="text-gray-600 text-center mt-2 text-sm sm:text-base">
            Ask questions about Lyzr's products, features, and company
            information
          </p>
        </div>
      </div>

      {/* Chat Container */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-2xl mx-auto px-4 py-6 sm:py-8">
          {messages.length === 0 ? (
            <div className="flex items-center justify-center h-64">
              <p className="text-gray-500 text-center">
                Start a conversation by asking a question about Lyzr
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${
                    message.type === 'user'
                      ? 'justify-end'
                      : 'justify-start'
                  }`}
                >
                  <div
                    className={`max-w-xs sm:max-w-md lg:max-w-lg px-4 py-3 rounded-lg ${
                      message.type === 'user'
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-900'
                    }`}
                  >
                    <p className="text-sm sm:text-base break-words">
                      {message.content}
                    </p>
                    {message.type === 'agent' &&
                      message.metadata &&
                      (message.metadata.confidence ||
                        message.metadata.sources?.length) && (
                        <div className="mt-3 pt-3 border-t border-gray-300 space-y-1">
                          {message.metadata.confidence !== undefined && (
                            <p className="text-xs text-gray-600">
                              Confidence: {Math.round(
                                message.metadata.confidence * 100
                              )}%
                            </p>
                          )}
                          {message.metadata.sources &&
                            message.metadata.sources.length > 0 && (
                              <div className="text-xs text-gray-600">
                                <p className="font-medium">Sources:</p>
                                <ul className="list-disc list-inside mt-1">
                                  {message.metadata.sources.map((source, idx) => (
                                    <li key={idx} className="truncate">
                                      {source}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          {message.metadata.processing_time &&
                            message.metadata.processing_time !==
                              'Unknown' && (
                              <p className="text-xs text-gray-500 mt-2">
                                Processed in{' '}
                                {message.metadata.processing_time}
                              </p>
                            )}
                        </div>
                      )}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex justify-start">
                  <div className="bg-gray-100 text-gray-900 px-4 py-3 rounded-lg flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <p className="text-sm">Processing your question...</p>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>
      </div>

      {/* Input Bar */}
      <div className="border-t border-gray-200 bg-white px-4 py-4 sm:py-6">
        <div className="max-w-2xl mx-auto">
          <form onSubmit={handleSubmit} className="flex gap-2 sm:gap-3">
            <Input
              type="text"
              placeholder="Ask a question about Lyzr..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
              className="flex-1 text-sm sm:text-base"
            />
            <Button
              type="submit"
              disabled={loading || !input.trim()}
              className="px-3 sm:px-4 bg-blue-600 hover:bg-blue-700 text-white"
            >
              <SendHorizontal className="w-4 h-4 sm:w-5 sm:h-5" />
            </Button>
          </form>
        </div>
      </div>

      {/* Footer */}
      <div className="border-t border-gray-200 bg-gray-50 px-4 py-3">
        <p className="text-center text-xs text-gray-600 max-w-2xl mx-auto">
          Powered by Lyzr website knowledge
        </p>
      </div>
    </div>
  )
}
