'use client';

import { useState, useEffect } from 'react';
import { WalletGate } from '@/components/wallet-gate';
import { TerminalCommand } from '@/components/terminal-command';
import { CyberpunkBackground } from '@/components/matrix-background';
import {
	WebPreview,
	WebPreviewNavigation,
	WebPreviewUrl,
	WebPreviewBody,
} from '@/components/web-preview';

// Cyberpunk Terminal Components
import { SystemStatus } from '@/components/ui/terminal';

// Responsive Hooks
interface Chat {
	id: string;
	demo: string;
}

export default function Home() {
	const [walletAddress, setWalletAddress] = useState<string | null>(null);
	const [currentChat, setCurrentChat] = useState<Chat | null>(null);
	const [isLoading, setIsLoading] = useState(false);
	const [loadingProgress, setLoadingProgress] = useState(0);
	const [totalAppsGenerated, setTotalAppsGenerated] = useState(0);
	const [showPreview, setShowPreview] = useState(false);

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
					if (prev >= 75) return prev;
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

	const handleTerminalCommand = async (command: string) => {
		const [cmd, ...args] = command.split(' ');

		if (cmd === 'build') {
			const description = args.join(' ');
			if (!description) return;

			setIsLoading(true);

			try {
				const response = await fetch('/api/chat', {
					method: 'POST',
					headers: {
						'Content-Type': 'application/json',
					},
					body: JSON.stringify({
						message: description,
						chatId: currentChat?.id,
					}),
				});

				if (!response.ok) {
					throw new Error('Failed to create chat');
				}

				const chat: Chat = await response.json();
				setCurrentChat(chat);
				setTotalAppsGenerated(prev => prev + 1);
				setLoadingProgress(100);
			} catch (error) {
				console.error('Error:', error);
			} finally {
				setIsLoading(false);
			}
		} else if (cmd === 'preview') {
			setShowPreview(!showPreview);
		}
	};

	// Show wallet gate if no wallet address is set
	if (!walletAddress) {
		return (
			<CyberpunkBackground className="h-screen dark gits-theme">
				<WalletGate onWalletSubmitted={handleWalletSubmitted} />
			</CyberpunkBackground>
		);
	}

	// Cyberpunk Terminal Interface
	return (
		<CyberpunkBackground className="h-screen dark gits-theme">
			<div className="h-screen flex relative overflow-hidden">
				{/* Terminal Panel */}
				<div className="w-1/2 flex flex-col border-r-2 border-gits-cyan shadow-[2px_0_10px_rgba(0,255,209,0.3)]">
					{/* Header */}
					<div className="border-b-2 border-gits-cyan/30 p-4 h-16 flex items-center justify-between bg-gits-dark-secondary relative">
						{/* Holographic effect */}
						<div className="absolute inset-0 holographic opacity-20"></div>

						<div className="flex items-center gap-4 relative z-10">
							<h1 className="text-xl font-bold text-gits-cyan neon-text tracking-wider">
								SMXTH NEURAL INTERFACE
							</h1>
							<div className="flex items-center gap-3">
								<div className="px-2 py-1 bg-gits-dark border border-gits-green text-gits-green text-xs font-mono">
									LVL {totalAppsGenerated.toString().padStart(2, '0')}
								</div>
								<SystemStatus status={isLoading ? "LOADING" : "ONLINE"} />
							</div>
						</div>

						<div className="flex items-center gap-3 relative z-10">
							<div className="px-2 py-1 bg-gits-dark border border-gits-cyan text-gits-cyan text-xs font-mono hover:bg-gits-cyan hover:text-gits-dark transition-colors cursor-pointer">
								CA: {process.env.NEXT_PUBLIC_CA_ADDRESS || 'ENCRYPTED'}
							</div>
							{currentChat && (
								<div className="px-2 py-1 bg-gits-dark border border-gits-green text-gits-green text-xs font-mono">
									LIVE: {currentChat.id.slice(0, 6).toUpperCase()}
								</div>
							)}
						</div>
					</div>

					{/* Terminal Content */}
					<TerminalCommand
						onCommand={handleTerminalCommand}
						isLoading={isLoading}
						loadingProgress={loadingProgress}
						className="flex-1"
					/>
				</div>

				{/* Preview Panel */}
				<div className="w-1/2 flex flex-col bg-gits-dark">
					{/* Preview Header */}
					<div className="border-b-2 border-gits-cyan/30 p-4 h-16 flex items-center justify-between bg-gits-dark-secondary relative">
						<div className="absolute inset-0 holographic opacity-20"></div>

						<div className="flex items-center gap-4 relative z-10">
							<div className="px-2 py-1 bg-gits-dark border border-gits-purple text-gits-purple text-xs font-mono">
								NEURAL PREVIEW
							</div>
						</div>

						<div className="relative z-10">
							<SystemStatus
								status={currentChat ? "ONLINE" : "STANDBY"}
								className={currentChat ? "text-gits-green" : "text-gits-cyan/60"}
							/>
						</div>
					</div>

					{/* Preview Content */}
					<div className="flex-1 relative border-2 border-gits-cyan/20 m-4 mt-0 rounded-lg overflow-hidden">
						{currentChat ? (
							<WebPreview className="h-full">
								<WebPreviewNavigation className="bg-gits-dark-secondary border-b border-gits-cyan/30">
									<div className="flex items-center gap-3 flex-1 p-2">
										<WebPreviewUrl
											readOnly
											placeholder="NEURAL LINK ESTABLISHED..."
											value={currentChat?.demo}
											className="font-mono text-xs bg-gits-dark border border-gits-cyan text-gits-cyan flex-1 px-2 py-1"
										/>
										{currentChat?.demo && (
											<button className="px-2 py-1 bg-gits-dark border border-gits-cyan text-gits-cyan text-xs font-mono hover:bg-gits-cyan hover:text-gits-dark transition-colors">
												<a href={currentChat.demo} target="_blank" rel="noopener noreferrer">
													OPEN
												</a>
											</button>
										)}
									</div>
								</WebPreviewNavigation>
								<div className="flex-1">
									<WebPreviewBody
										src={currentChat?.demo}
										className="bg-gits-dark h-full"
									/>
								</div>
							</WebPreview>
						) : (
							<div className="flex items-center justify-center h-full bg-gits-dark relative">
								{/* Scan lines effect */}
								<div className="absolute inset-0 scan-lines opacity-30"></div>

								<div className="text-center space-y-8 p-12 relative z-10">
									<div className="space-y-4">
										<div className="text-gits-cyan text-2xl tracking-wider font-mono neon-text">
											NEURAL PREVIEW
										</div>
										<div className="px-3 py-1 bg-gits-dark border border-gits-cyan/60 text-gits-cyan/60 text-sm font-mono inline-block">
											STATUS: STANDBY
										</div>
									</div>

									<div className="text-gits-amber text-lg font-mono animate-pulse">
										NO SIGNAL - AWAITING NEURAL INPUT
									</div>

									<div className="w-64 h-2 bg-gits-dark-secondary border border-gits-cyan/30 relative overflow-hidden mx-auto">
										<div className="absolute inset-0 bg-gradient-to-r from-transparent via-gits-cyan/20 to-transparent animate-pulse"></div>
									</div>

									<div className="text-sm font-mono text-gits-cyan/60">
										ENTER COMMAND TO INITIALIZE
									</div>
								</div>
							</div>
						)}
					</div>
				</div>
			</div>
		</CyberpunkBackground>
	);
}
