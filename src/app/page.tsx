'use client';

import { useState, useEffect } from 'react';

import {
  PromptInputSubmit,
} from '@/components/prompt-input';
import { Alert, AlertDescription } from '@/components/ui/8bit/alert';
import {
  Conversation,
  ConversationContent,
} from '@/components/conversation';
import {
  WebPreview,
  WebPreviewNavigation,
  WebPreviewUrl,
  WebPreviewBody,
} from '@/components/web-preview';
import { Skeleton } from '@/components/ui/8bit/skeleton';
import { Suggestions, Suggestion } from '@/components/suggestion';
import { Reasoning, ReasoningContent, ReasoningTrigger } from '@/components/reasoning';
import { Sources, SourcesContent, SourcesTrigger } from '@/components/sources';

// 8bitcn Components
import { Button } from '@/components/ui/8bit/button';
import { Badge } from '@/components/ui/8bit/badge';
import { Progress } from '@/components/ui/8bit/progress';
import { Textarea } from '@/components/ui/8bit/textarea';

interface Chat {
  id: string;
  demo: string;
}

export default function Home() {
  const [message, setMessage] = useState('');
  const [currentChat, setCurrentChat] = useState<Chat | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [totalAppsGenerated, setTotalAppsGenerated] = useState(0);
  const [chatHistory, setChatHistory] = useState<
    Array<{
      type: 'user' | 'assistant';
      content: string;
      reasoning?: string;
      sources?: Array<{ title: string; url: string }>;
    }>
  >([]);

  // Simulate loading progress
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isLoading) {
      setLoadingProgress(0);
      interval = setInterval(() => {
        setLoadingProgress(prev => {
          if (prev >= 95) return prev; // Cap at 95% until actual completion
          return prev + Math.random() * 10;
        });
      }, 200);
    } else {
      setLoadingProgress(0);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isLoading]);

  const handleSendMessage = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!message.trim() || isLoading) return;

    const userMessage = message.trim();
    setMessage('');
    setIsLoading(true);

    setChatHistory((prev) => [...prev, { type: 'user', content: userMessage }]);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: userMessage,
          chatId: currentChat?.id,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to create chat');
      }

      const chat: Chat = await response.json();
      setCurrentChat(chat);
      setTotalAppsGenerated(prev => prev + 1);
      setLoadingProgress(100); // Complete the progress

      setChatHistory((prev) => [
        ...prev,
        {
          type: 'assistant',
          content: 'APP COMPLETE! Your application has been created successfully.',
          reasoning: 'Analyzed your requirements and created a custom React component. The implementation includes modern styling, responsive design, and follows best practices for accessibility and performance.',
          sources: [
            { title: 'Smxth API', url: 'https://github.com/anthropics/claude-code' },
            { title: 'React Documentation', url: 'https://react.dev' }
          ]
        },
      ]);
    } catch (error) {
      console.error('Error:', error);
      setChatHistory((prev) => [
        ...prev,
        {
          type: 'assistant',
          content:
            'ERROR: Failed to create application. Please try again.',
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRetry = () => {
    if (chatHistory.length > 0) {
      const lastUserMessage = chatHistory
        .filter(msg => msg.type === 'user')
        .pop();
      if (lastUserMessage) {
        setMessage(lastUserMessage.content);
      }
    }
  };

  const handleCopy = (content: string) => {
    navigator.clipboard.writeText(content);
  };

  return (
    <div className="h-screen flex relative overflow-hidden bg-background">
      
      {/* Chat Panel */}
      <div className="w-1/2 flex flex-col border-r-4 border-foreground">
        {/* Header */}
        <div className="border-b-4 border-foreground p-4 h-20 flex items-center justify-between bg-background">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-bold retro text-foreground">SMXTH</h1>
            <div className="flex items-center gap-3">
              <Badge font="retro" variant="secondary" className="text-xs">
                LEVEL {chatHistory.length.toString().padStart(2, '0')}
              </Badge>
              <Badge font="retro" variant="outline" className="text-xs">
                {totalAppsGenerated.toString().padStart(3, '0')} APPS
              </Badge>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {currentChat && (
              <Badge font="retro" variant="default" className="text-xs">
                LIVE: {currentChat.id.slice(0, 6).toUpperCase()}
              </Badge>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {chatHistory.length === 0 ? (
            <div className="text-center mt-12 space-y-8">
              <div className="retro space-y-4">
                <p className="text-3xl text-foreground mb-4 tracking-wider">
                  SMXTH PLATFORM
                </p>
                <p className="text-lg text-primary">
                  INSERT PROMPT TO CONTINUE
                </p>
              </div>
              <div className="flex justify-center">
                <Progress value={0} className="w-80" />
              </div>
              <p className="text-muted-foreground text-sm retro">
                DESCRIBE YOUR APP TO START GENERATING
              </p>
            </div>
          ) : (
            <>
              <Conversation>
                <ConversationContent>
                  {chatHistory.map((msg, index) => (
                    <div key={index} className="space-y-2">
                      <div className="flex items-start gap-3">
                        {msg.type === 'user' ? (
                          <Badge font="retro" variant="outline" className="text-xs shrink-0 mt-1">
                            USER
                          </Badge>
                        ) : (
                          <Badge font="retro" variant="secondary" className="text-xs shrink-0 mt-1">
                            SMXTH
                          </Badge>
                        )}
                        <Alert font="retro" variant="default" className="flex-1">
                          <AlertDescription className="retro">{msg.content}</AlertDescription>
                        </Alert>
                      </div>
                      
                      {msg.type === 'assistant' && (
                        <div className="space-y-2">
                          {msg.reasoning && (
                            <div className="ml-8">
                              <Reasoning isStreaming={false}>
                                <ReasoningTrigger className="retro text-xs">
                                  THINKING PROCESS
                                </ReasoningTrigger>
                                <ReasoningContent className="retro text-sm bg-muted/30 border-l-4 border-primary pl-3">
                                  {msg.reasoning}
                                </ReasoningContent>
                              </Reasoning>
                            </div>
                          )}
                          
                          {msg.sources && msg.sources.length > 0 && (
                            <div className="ml-8">
                              <Sources>
                                <SourcesTrigger count={msg.sources.length} className="retro text-xs">
                                  SOURCES ({msg.sources.length})
                                </SourcesTrigger>
                                <SourcesContent className="space-y-2">
                                  {msg.sources.map((source, idx) => (
                                    <div key={idx} className="p-2 border-2 border-foreground/20 bg-muted/30 text-sm">
                                      <a 
                                        href={source.url} 
                                        target="_blank" 
                                        rel="noopener noreferrer"
                                        className="text-primary hover:underline retro text-xs"
                                      >
                                        {source.title}
                                      </a>
                                    </div>
                                  ))}
                                </SourcesContent>
                              </Sources>
                            </div>
                          )}
                          
                          <div className="flex gap-2 mt-3 ml-8">
                            <Button 
                              font="retro" 
                              variant="outline" 
                              size="sm"
                              onClick={handleRetry}
                              className="text-xs hover:bg-primary/10"
                            >
                              RETRY
                            </Button>
                            <Button 
                              font="retro" 
                              variant="outline" 
                              size="sm"
                              onClick={() => handleCopy(msg.content)}
                              className="text-xs hover:bg-secondary/10"
                            >
                              COPY
                            </Button>
                            <Button 
                              font="retro" 
                              variant="outline" 
                              size="sm"
                              className="text-xs hover:bg-accent/10"
                            >
                              SHARE
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </ConversationContent>
              </Conversation>
              {isLoading && (
                <div className="flex items-start gap-3">
                  <Badge font="retro" variant="secondary" className="text-xs shrink-0 mt-1">
                    SMXTH
                  </Badge>
                  <Alert font="retro" variant="default" className="flex-1">
                    <AlertDescription>
                      <div className="space-y-4 p-4">
                        <div className="flex items-center gap-3 retro">
                          <Skeleton className="h-4 w-4" />
                          <span className="animate-pulse">PROCESSING...</span>
                        </div>
                        
                        {/* Progress Bar */}
                        <div className="space-y-2">
                          <div className="flex justify-between text-xs retro">
                            <span>PROGRESS:</span>
                            <span>{Math.round(loadingProgress)}%</span>
                          </div>
                          <Progress value={loadingProgress} className="w-full" />
                        </div>
                        
                        <div className="text-center space-y-1">
                          <Badge font="retro" variant="secondary" className="text-xs">
                            ACTIVE
                          </Badge>
                          <p className="text-xs text-muted-foreground retro">
                            CREATING COMPONENTS...
                          </p>
                        </div>
                      </div>
                    </AlertDescription>
                  </Alert>
                </div>
              )}
            </>
          )}
        </div>

        {/* Input Section */}
        <div className="border-t-4 border-foreground p-6 bg-background">
          {!currentChat && (
            <div className="space-y-3">
              <div className="text-center">
                <Badge font="retro" variant="outline" className="text-sm">
                  QUICK START
                </Badge>
              </div>
              <Suggestions>
                <Suggestion
                  onClick={() =>
                    setMessage('Build a classic Pac-Man game with pixel-perfect maze and ghost AI')
                  }
                  suggestion="BUILD PACMAN"
                />
                <Suggestion
                  onClick={() => setMessage('Create a retro memecoin landing page with 8-bit animations and pixel art characters')}
                  suggestion="MEMECOIN LANDING"
                />
                <Suggestion
                  onClick={() =>
                    setMessage('Design a landing page for a mystical coffee shop')
                  }
                  suggestion="COFFEE SHOP"
                />
                <Suggestion
                  onClick={() =>
                    setMessage('Create a pixelated gaming dashboard with 8-bit stats and arcade-style leaderboards')
                  }
                  suggestion="DASHBOARD"
                />
              </Suggestions>
            </div>
          )}
          <div className="flex gap-2">
            <form
              onSubmit={handleSendMessage}
              className="mt-6 w-full max-w-2xl mx-auto relative"
            >
              <Textarea
                onChange={(e) => setMessage(e.target.value)}
                value={message}
                className="pr-12 min-h-[80px] retro text-base border-4 border-foreground bg-background"
                placeholder="ENTER YOUR PROMPT..."
                font="retro"
              />
              <PromptInputSubmit
                className="absolute bottom-2 right-2"
                disabled={!message}
                status={isLoading ? 'streaming' : 'ready'}
              />
            </form>
          </div>
          {message && (
            <div className="mt-4 flex justify-center">
              <Badge font="retro" variant="secondary" className="text-sm">
                READY
              </Badge>
            </div>
          )}
        </div>
      </div>

      {/* Preview Panel */}
      <div className="w-1/2 flex flex-col bg-background">
        {/* Preview Header */}
        <div className="border-b-4 border-foreground p-4 h-20 flex items-center justify-between bg-background">
          <div className="flex items-center gap-4">
            <Badge font="retro" variant="secondary" className="text-sm">
              PREVIEW
            </Badge>
          </div>
          <Badge font="retro" variant="outline" className="text-sm">
            {currentChat ? 'LIVE' : 'STANDBY'}
          </Badge>
        </div>
        
        <WebPreview className="border-4 border-foreground flex-1">
          <WebPreviewNavigation className="bg-muted border-b-4 border-foreground">
            <div className="flex items-center gap-3 flex-1">
              <WebPreviewUrl
                readOnly
                placeholder="AWAITING APP..."
                value={currentChat?.demo}
                className="retro text-sm bg-background border-4 border-foreground flex-1"
              />
              {currentChat?.demo && (
                <Button font="retro" variant="outline" size="sm" asChild>
                  <a href={currentChat.demo} target="_blank" rel="noopener noreferrer">
                    OPEN
                  </a>
                </Button>
              )}
            </div>
          </WebPreviewNavigation>
          <div className="flex-1 relative">
            <WebPreviewBody 
              src={currentChat?.demo} 
              className="bg-background"
            />
            {!currentChat && (
              <div className="absolute inset-0 flex items-center justify-center bg-background">
                <div className="text-center space-y-8 p-12">
                  <div className="space-y-4">
                    <div className="retro text-primary text-2xl tracking-wider">
                      SMXTH PREVIEW
                    </div>
                    <Badge font="retro" variant="outline" className="text-sm">
                      STATUS: STANDBY
                    </Badge>
                  </div>
                  
                  <div className="retro text-muted-foreground text-lg">
                    NO SIGNAL - AWAITING OUTPUT
                  </div>
                  
                  <div className="flex justify-center">
                    <Progress value={0} className="w-64" />
                  </div>
                  
                  <div className="text-sm retro text-muted-foreground">
                    ENTER A PROMPT TO START
                  </div>
                </div>
              </div>
            )}
          </div>
        </WebPreview>
      </div>
    </div>
  );
}
