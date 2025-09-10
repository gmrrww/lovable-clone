'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/8bit/button';
import { Input } from '@/components/ui/8bit/input';
import { Alert, AlertDescription } from '@/components/ui/8bit/alert';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/8bit/card';
import { Badge } from '@/components/ui/8bit/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/8bit/tooltip';

interface WalletGateProps {
  onWalletSubmitted: (walletAddress: string) => void;
}

const SOLANA_ADDRESS_REGEX = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export function WalletGate({ onWalletSubmitted }: WalletGateProps) {
  const [walletAddress, setWalletAddress] = useState('');
  const [isValidating, setIsValidating] = useState(false);
  const [error, setError] = useState('');
  const [copiedCA, setCopiedCA] = useState(false);

  const validateSolanaAddress = (address: string): boolean => {
    if (!address || address.length < 32 || address.length > 44) {
      return false;
    }
    return SOLANA_ADDRESS_REGEX.test(address);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!walletAddress.trim()) {
      setError('WALLET ADDRESS REQUIRED');
      return;
    }

    setIsValidating(true);
    setError('');

    // Simulate validation delay for retro feel
    await new Promise(resolve => setTimeout(resolve, 800));

    if (!validateSolanaAddress(walletAddress.trim())) {
      setError('INVALID SOLANA WALLET FORMAT');
      setIsValidating(false);
      return;
    }

    setIsValidating(false);
    onWalletSubmitted(walletAddress.trim());
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      setWalletAddress(text);
      setError('');
    } catch (err) {
      setError('CLIPBOARD ACCESS DENIED');
    }
  };

  const handleCopyCA = () => {
    const caAddress = process.env.NEXT_PUBLIC_CA_ADDRESS || '???';
    navigator.clipboard.writeText(caAddress);
    setCopiedCA(true);
    setTimeout(() => setCopiedCA(false), 2000);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center space-y-4">
          <CardTitle className="text-2xl retro text-foreground">
            SMXTH ACCESS
          </CardTitle>
          <Badge font="retro" variant="secondary" className="mx-auto">
            WALLET VERIFICATION
          </Badge>
        </CardHeader>
        
        <CardContent className="space-y-6">
          <div className="text-center space-y-2">
            <p className="retro text-sm text-muted-foreground">
              PASTE YOUR SOLANA WALLET ADDRESS
            </p>
            <p className="retro text-xs text-muted-foreground">
              ACCESS REQUIRED TO CONTINUE
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Input
                font="retro"
                type="text"
                placeholder="Paste your wallet address here..."
                value={walletAddress}
                onChange={(e) => {
                  setWalletAddress(e.target.value);
                  setError('');
                }}
                className="text-center text-xs break-all"
                disabled={isValidating}
              />
              
              <div className="flex gap-2">
                <Button
                  type="button"
                  font="retro"
                  variant="outline"
                  size="sm"
                  onClick={handlePaste}
                  className="flex-1 text-xs"
                  disabled={isValidating}
                >
                  📋 PASTE
                </Button>
                <Button
                  type="button"
                  font="retro"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setWalletAddress('');
                    setError('');
                  }}
                  className="flex-1 text-xs"
                  disabled={isValidating}
                >
                  🗑 CLEAR
                </Button>
              </div>
            </div>

            {error && (
              <Alert font="retro" variant="destructive">
                <AlertDescription className="retro text-xs text-center">
                  {error}
                </AlertDescription>
              </Alert>
            )}

            <Button
              type="submit"
              font="retro"
              className="w-full"
              disabled={!walletAddress.trim() || isValidating}
            >
              {isValidating ? 'VALIDATING...' : 'ENTER PLATFORM'}
            </Button>
          </form>

        </CardContent>
      </Card>
      
      <div className="text-center mt-4">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Badge 
                font="retro" 
                variant="outline" 
                className="text-xs retro-copy hover:bg-muted transition-colors cursor-pointer"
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
      </div>
    </div>
  );
}