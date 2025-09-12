'use client';

import { useState, useEffect } from 'react';
import { WalletGate } from '@/components/wallet-gate';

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
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/8bit/tooltip';
import ManaBar from '@/components/ui/8bit/mana-bar';
import { Textarea } from '@/components/ui/8bit/textarea';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/8bit/card';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/8bit/sheet';

// Responsive Hooks
import { useIsMobile } from '@/hooks/use-mobile';

interface Chat {
  id: string;
  demo: string;
}

export default function Home() {
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [currentChat, setCurrentChat] = useState<Chat | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [totalAppsGenerated, setTotalAppsGenerated] = useState(0);
  const [showPreview, setShowPreview] = useState(false);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [copiedCA, setCopiedCA] = useState(false);
  const [chatHistory, setChatHistory] = useState<
    Array<{
      type: 'user' | 'assistant';
      content: string;
      reasoning?: string;
      sources?: Array<{ title: string; url: string }>;
    }>
  >([]);

  const isMobile = useIsMobile();

  const handleWalletSubmitted = (address: string) => {
    setWalletAddress(address);
  };

  // Simulate loading progress with natural progression
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isLoading) {
      setLoadingProgress(0);
      interval = setInterval(() => {
        setLoadingProgress(prev => {
          if (prev >= 75) return prev; // Hard cap at 75% until actual completion
          
          // Very slow exponential decay
          const remaining = 75 - prev;
          const increment = Math.max(0.1, remaining * 0.02 + Math.random() * 0.3);
          
          return Math.min(75, prev + increment);
        });
      }, 800);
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

  const handleCopyCA = () => {
    const caAddress = process.env.NEXT_PUBLIC_CA_ADDRESS || '???';
    navigator.clipboard.writeText(caAddress);
    setCopiedCA(true);
    setTimeout(() => setCopiedCA(false), 2000);
  };

  const handleSuggestionClick = (suggestionText: string) => {
    setMessage(suggestionText);
    setIsSheetOpen(false);
  };

  const togglePreview = () => {
    setShowPreview(!showPreview);
    setIsSheetOpen(false);
  };

  // Show wallet gate if no wallet address is set
  if (!walletAddress) {
    return <WalletGate onWalletSubmitted={handleWalletSubmitted} />;
  }

  // Mobile Layout
  if (isMobile) {
    return (
      <div className="h-screen flex flex-col relative overflow-hidden bg-background">
        {/* Mobile Header */}
        <div className="border-b-4 border-foreground p-4 h-16 flex items-center justify-between bg-background">
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-bold retro text-foreground">SMXTH</h1>
            <Badge font="retro" variant="secondary" className="text-xs">
              LV{chatHistory.length.toString().padStart(2, '0')}
            </Badge>
          </div>
          
          <div className="flex items-center gap-2">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Badge 
                    font="retro" 
                    variant="outline" 
                    className="text-xs retro-copy hover:bg-muted transition-colors"
                    onClick={handleCopyCA}
                  >
                    CA: {process.env.NEXT_PUBLIC_CA_ADDRESS || '???'}
                  </Badge>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-xs retro">{copiedCA ? 'COPIED!' : 'CLICK TO COPY'}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
            {currentChat && (
              <Button
                font="retro"
                variant="outline"
                size="sm"
                onClick={togglePreview}
                className="text-xs"
              >
                {showPreview ? 'CHAT' : 'VIEW'}
              </Button>
            )}
            
            <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
              <SheetTrigger asChild>
                <Button font="retro" variant="outline" size="sm" className="text-xs">
                  MENU
                </Button>
              </SheetTrigger>
              <SheetContent side="bottom" font="retro" className="h-[60vh]">
                <SheetHeader>
                  <SheetTitle className="retro text-lg">QUICK ACTIONS</SheetTitle>
                  <SheetDescription className="retro text-sm text-muted-foreground">
                    Start building with preset templates
                  </SheetDescription>
                </SheetHeader>
                
                <div className="space-y-4 mt-6">
                  <div className="grid gap-3">
                    <Button
                      font="retro"
                      variant="default"
                      size="lg"
                      onClick={() => handleSuggestionClick('Create a retro Pac-Man game with: yellow Pac-Man with animated mouth that opens/closes, four colored ghosts (red Blinky, pink Pinky, cyan Inky, orange Clyde) with distinct eyes and chase/scatter AI behaviors, smart pathfinding that avoids walls, power pellets that make ghosts vulnerable and turn blue, classic maze layout with collectible dots, smooth 8-bit pixel animations, and authentic arcade sound effects')}
                      className="w-full justify-start text-left h-12"
                    >
                      🎮 BUILD PACMAN
                    </Button>
                    <Button
                      font="retro"
                      variant="secondary"
                      size="lg"
                      onClick={() => handleSuggestionClick('Create a retro memecoin landing page with 8-bit animations and pixel art characters')}
                      className="w-full justify-start text-left h-12"
                    >
                      💰 MEMECOIN LANDING
                    </Button>
                    <Button
                      font="retro"
                      variant="outline"
                      size="lg"
                      onClick={() => handleSuggestionClick('Design a landing page for a mystical coffee shop')}
                      className="w-full justify-start text-left h-12"
                    >
                      ☕ COFFEE SHOP
                    </Button>
                  </div>
                  
                  {currentChat && (
                    <div className="pt-4 border-t-2 border-foreground">
                      <Button
                        font="retro"
                        variant="default"
                        size="lg"
                        onClick={togglePreview}
                        className="w-full h-12"
                      >
                        👁 {showPreview ? 'BACK TO CHAT' : 'VIEW PREVIEW'}
                      </Button>
                    </div>
                  )}
                  
                  <div className="text-center pt-2">
                    <Badge font="retro" variant="outline" className="text-xs">
                      {totalAppsGenerated.toString().padStart(3, '0')} APPS GENERATED
                    </Badge>
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>

        {/* Mobile Content Area */}
        {showPreview && currentChat ? (
          /* Preview Mode */
          <Card className="flex-1 m-4 mt-0">
            <CardHeader className="p-4">
              <CardTitle className="retro text-sm flex items-center justify-between">
                <span>LIVE PREVIEW</span>
                <Badge font="retro" variant="default" className="text-xs">
                  {currentChat.id.slice(0, 6).toUpperCase()}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 flex-1">
              <WebPreview className="h-full">
                <WebPreviewNavigation className="bg-muted border-b-2 border-foreground">
                  <WebPreviewUrl
                    readOnly
                    placeholder="Loading..."
                    value={currentChat?.demo}
                    className="retro text-xs bg-background border-2 border-foreground flex-1"
                  />
                </WebPreviewNavigation>
                <WebPreviewBody 
                  src={currentChat?.demo} 
                  className="bg-background flex-1"
                />
              </WebPreview>
            </CardContent>
          </Card>
        ) : (
          /* Chat Mode */
          <>
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {chatHistory.length === 0 ? (
                <Card className="mt-8">
                  <CardContent className="p-8 text-center space-y-6">
                    <div className="retro space-y-4">
                      <p className="text-2xl text-foreground tracking-wider">
                        SMXTH PLATFORM
                      </p>
                      <p className="text-lg text-primary">
                        INSERT PROMPT
                      </p>
                    </div>
                    <ManaBar value={0} className="w-full" variant="retro" />
                    <p className="text-muted-foreground text-sm retro">
                      TAP MENU FOR QUICK START
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <>
                  <Conversation>
                    <ConversationContent>
                      {chatHistory.map((msg, index) => (
                        <Card key={index} className="mb-4">
                          <CardContent className="p-4">
                            <div className="flex items-start gap-3 mb-3">
                              <Badge 
                                font="retro" 
                                variant={msg.type === 'user' ? 'outline' : 'secondary'} 
                                className="text-xs shrink-0"
                              >
                                {msg.type === 'user' ? 'USER' : 'SMXTH'}
                              </Badge>
                            </div>
                            
                            <Alert font="retro" variant="default">
                              <AlertDescription className="retro text-sm">
                                {msg.content}
                              </AlertDescription>
                            </Alert>
                            
                            {msg.type === 'assistant' && (
                              <div className="space-y-3 mt-4">
                                {msg.reasoning && (
                                  <Reasoning isStreaming={false}>
                                    <ReasoningTrigger className="retro text-xs">
                                      THINKING PROCESS
                                    </ReasoningTrigger>
                                    <ReasoningContent className="retro text-xs bg-muted/30 border-l-2 border-primary pl-3">
                                      {msg.reasoning}
                                    </ReasoningContent>
                                  </Reasoning>
                                )}
                                
                                {msg.sources && msg.sources.length > 0 && (
                                  <Sources>
                                    <SourcesTrigger count={msg.sources.length} className="retro text-xs">
                                      SOURCES ({msg.sources.length})
                                    </SourcesTrigger>
                                    <SourcesContent className="space-y-2">
                                      {msg.sources.map((source, idx) => (
                                        <div key={idx} className="p-2 border border-foreground/20 bg-muted/30 text-xs">
                                          <a 
                                            href={source.url} 
                                            target="_blank" 
                                            rel="noopener noreferrer"
                                            className="text-primary hover:underline retro"
                                          >
                                            {source.title}
                                          </a>
                                        </div>
                                      ))}
                                    </SourcesContent>
                                  </Sources>
                                )}
                                
                                <div className="flex gap-2 mt-3">
                                  <Button 
                                    font="retro" 
                                    variant="outline" 
                                    size="sm"
                                    onClick={handleRetry}
                                    className="text-xs flex-1"
                                  >
                                    RETRY
                                  </Button>
                                  <Button 
                                    font="retro" 
                                    variant="outline" 
                                    size="sm"
                                    onClick={() => handleCopy(msg.content)}
                                    className="text-xs flex-1"
                                  >
                                    COPY
                                  </Button>
                                </div>
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      ))}
                    </ConversationContent>
                  </Conversation>
                  
                  {isLoading && (
                    <Card>
                      <CardContent className="p-4">
                        <div className="flex items-start gap-3 mb-3">
                          <Badge font="retro" variant="secondary" className="text-xs shrink-0">
                            SMXTH
                          </Badge>
                        </div>
                        
                        <Alert font="retro" variant="default">
                          <AlertDescription>
                            <div className="space-y-4 p-4">
                              <div className="flex items-center gap-3 retro">
                                <Skeleton className="h-4 w-4" />
                                <span className="animate-pulse text-sm">PROCESSING...</span>
                              </div>
                              
                              <div className="space-y-2">
                                <div className="flex justify-between text-xs retro">
                                  <span>PROGRESS:</span>
                                  <span>{Math.round(loadingProgress)}%</span>
                                </div>
                                <ManaBar value={loadingProgress} className="w-full" variant="retro" />
                              </div>
                              
                              <div className="text-center">
                                <Badge font="retro" variant="secondary" className="text-xs">
                                  ACTIVE
                                </Badge>
                              </div>
                            </div>
                          </AlertDescription>
                        </Alert>
                      </CardContent>
                    </Card>
                  )}
                </>
              )}
            </div>

            {/* Mobile Input Section */}
            <div className="border-t-4 border-foreground p-4 bg-background">
              <form onSubmit={handleSendMessage} className="w-full">
                <div className="flex gap-2">
                  <Textarea
                    onChange={(e) => setMessage(e.target.value)}
                    value={message}
                    className="flex-1 min-h-[60px] retro text-sm border-4 border-foreground bg-background resize-none"
                    placeholder="ENTER PROMPT..."
                    font="retro"
                  />
                  <div className="flex flex-col gap-1 justify-between h-[60px]">
                    <PromptInputSubmit
                      disabled={!message}
                      status={isLoading ? 'streaming' : 'ready'}
                      className="flex-1 h-auto min-h-[28px]"
                      size="sm"
                    />
                    {!currentChat && (
                      <Button
                        type="button"
                        font="retro"
                        variant="outline"
                        size="sm"
                        onClick={() => setIsSheetOpen(true)}
                        className="text-xs px-2 h-[26px] flex-shrink-0"
                      >
                        📋
                      </Button>
                    )}
                  </div>
                </div>
                {message && (
                  <div className="mt-3 flex justify-center">
                    <Badge font="retro" variant="secondary" className="text-xs">
                      READY TO SEND
                    </Badge>
                  </div>
                )}
              </form>
            </div>
          </>
        )}
      </div>
    );
  }

  // Desktop Layout (Preserved Original)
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
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Badge 
                    font="retro" 
                    variant="outline" 
                    className="text-xs retro-copy hover:bg-muted transition-colors"
                    onClick={handleCopyCA}
                  >
                    CA: {process.env.NEXT_PUBLIC_CA_ADDRESS || '???'}
                  </Badge>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-xs retro">{copiedCA ? 'COPIED!' : 'CLICK TO COPY'}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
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
                <ManaBar value={0} className="w-80" variant="retro" />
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
                          <ManaBar value={loadingProgress} className="w-full" variant="retro" />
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
                    setMessage('Create a retro Pac-Man game with: yellow Pac-Man with animated mouth that opens/closes, four colored ghosts (red Blinky, pink Pinky, cyan Inky, orange Clyde) with distinct eyes and chase/scatter AI behaviors, smart pathfinding that avoids walls, power pellets that make ghosts vulnerable and turn blue, classic maze layout with collectible dots, smooth 8-bit pixel animations, and authentic arcade sound effects')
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
                    <ManaBar value={0} className="w-64" variant="retro" />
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