'use client';

import { useState, useEffect } from 'react';
import posthog from 'posthog-js';
import { getSessionId } from '@/lib/posthog-client';
import { TerminalCommand } from '@/components/terminal-command';
import { CyberpunkBackground } from '@/components/matrix-background';
import { WindowManagerProvider, useWindowManager } from '@/components/window-manager';
import { SystemLoggerProvider, useSystemLogger } from '@/hooks/use-system-logger';
import { TerminalWindow } from '@/components/terminal-window';
import { ProcessMonitor } from '@/components/process-monitor';
import { NeuralVisualizer } from '@/components/neural-visualizer';
import { CodeViewer, createCodeFiles } from '@/components/code-viewer';
import { ASCIIPreview } from '@/components/ascii-preview';
import { useKeyboardShortcuts } from '@/hooks/use-keyboard-shortcuts';
import { WindowDock } from '@/components/window-dock';
import { DarkModeToggle } from '@/components/dark-mode-toggle';

// Cyberpunk Terminal Components

// Responsive Hooks
interface Chat {
	id: string;
	demo: string;
	isDemoMode?: boolean;
	files?: Array<{
		name: string;
		content: string;
		locked: boolean;
	}>;
}

function MainTerminalInterface() {
	const { createWindow, windows, focusWindow, closeWindow, focusedWindowId, splitWindow, closePane, minimizeWindow } = useWindowManager();
	const { logs, addLog } = useSystemLogger();
	const { shortcuts } = useKeyboardShortcuts();
	const [currentChat, setCurrentChat] = useState<Chat | null>(null);
	const [isLoading, setIsLoading] = useState(false);
	const [loadingProgress, setLoadingProgress] = useState(0);
	const [, setTotalAppsGenerated] = useState(0);
	const [neuralMode, setNeuralMode] = useState<'idle' | 'thinking' | 'processing' | 'complete' | 'demo' | 'error'>('idle');
	const [showShortcuts, setShowShortcuts] = useState(false);
	const [initialized, setInitialized] = useState(false);
	const [activeProcesses, setActiveProcesses] = useState(0);

	// Simulate loading progress with natural progression
	useEffect(() => {
		let interval: NodeJS.Timeout;
		if (isLoading) {
			setLoadingProgress(0);
			setNeuralMode('thinking');
			interval = setInterval(() => {
				setLoadingProgress(prev => {
					if (prev >= 75) return prev;
					const remaining = 75 - prev;
					const increment = Math.max(0.1, remaining * 0.02 + Math.random() * 0.3);
					const newProgress = Math.min(75, prev + increment);

					// Update neural mode based on progress
					if (newProgress > 50) setNeuralMode('processing');
					if (newProgress >= 75) setNeuralMode('complete');

					return newProgress;
				});
			}, 800);
		} else {
			setLoadingProgress(0);
			setNeuralMode('idle');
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

			posthog.capture('app-build-submitted', {
				description_length: description.length,
			});
			addLog('info', 'api', 'Analytics: app-build-submitted event tracked');

			addLog('info', 'user', `Build command initiated: "${description}"`);
			setIsLoading(true);
			setActiveProcesses(prev => prev + 1);
			setLoadingProgress(10);
			setNeuralMode('processing');
			addLog('info', 'build', 'Build process started');

			// Progress simulation during build
			const progressInterval = setInterval(() => {
				setLoadingProgress(prev => {
					if (prev < 90) {
						return prev + Math.random() * 5; // Slowly increase progress
					}
					return prev;
				});
			}, 2000);

			try {
				// Create AbortController for timeout handling
				const controller = new AbortController();
				const timeoutId = setTimeout(() => controller.abort(), 300000); // 5 minutes timeout

				addLog('info', 'api', 'Sending request to build API...');
				const sessionId = getSessionId();
				if (sessionId) {
					addLog('info', 'api', `Analytics: Session replay linked (${sessionId.slice(0, 8)}...)`);
				}
				addLog('info', 'api', 'Analytics: LLM usage will be tracked via PostHog');
				const response = await fetch('/api/chat', {
					method: 'POST',
					headers: {
						'Content-Type': 'application/json',
					},
					body: JSON.stringify({
						message: description,
						chatId: currentChat?.id,
						sessionId: sessionId, // Link to session replay
					}),
					signal: controller.signal,
				});

				clearTimeout(timeoutId);
				addLog('success', 'api', `API response received: ${response.status}`);
				addLog('info', 'api', 'Analytics: LLM metrics captured');

				if (!response.ok) {
					const errorData = await response.json();

					// Handle graceful fallback for billing/API issues
					if (response.status === 402 || response.status === 401) {
						// This is a demo mode response, treat it as success
						if (errorData.fallbackAvailable) {
							throw new Error('Service temporarily unavailable');
						}
					}

					throw new Error(errorData.error || 'Failed to create chat');
				}

				const chat: Chat = await response.json();

				// Handle demo mode
				if (chat.isDemoMode) {
					addLog('warning', 'build', 'Entering demo mode - API credits exhausted');
					addLog('info', 'api', 'Analytics: Demo fallback triggered');
					setLoadingProgress(100);
					setNeuralMode('demo');

					// Show demo preview with description
					setTimeout(() => {
						addLog('info', 'window', 'Creating demo preview window');
						createWindow({
							title: `DEMO_${chat.id.slice(5, 11).toUpperCase()}`,
							type: 'preview',
							position: { x: 400, y: 100 },
							size: { width: 850, height: 650 },
							isMinimized: false,
							isMaximized: false,
							data: {
								url: `${chat.demo}?description=${encodeURIComponent(description)}`,
								chatData: {
									id: chat.id,
									demo: chat.demo,
									description: description,
									timestamp: new Date(),
									isDemoMode: true
								}
							}
						});
					}, 1000);
					return;
				}

				addLog('success', 'build', 'Application generated successfully');
				addLog('info', 'api', 'Analytics: Application generation completed');
				setCurrentChat(chat);
				setTotalAppsGenerated(prev => prev + 1);
				setLoadingProgress(100);
				setNeuralMode('complete');

				// Auto-spawn preview window
				setTimeout(() => {
					addLog('info', 'window', 'Creating application preview window');
					createWindow({
						title: `PREVIEW_${chat.id.slice(0, 6).toUpperCase()}`,
						type: 'preview',
						position: { x: 400, y: 100 },
						size: { width: 850, height: 650 },
						isMinimized: false,
						isMaximized: false,
						data: {
							url: chat.demo,
							chatData: {
								id: chat.id,
								demo: chat.demo,
								description: description,
								timestamp: new Date(),
								files: chat.files
							}
						}
					});
				}, 1000);

			} catch (error) {
				console.error('Error:', error);

				// Handle different types of errors with specific messages
				let errorMessage = 'Failed to build application';

				if (error instanceof Error) {
					if (error.name === 'AbortError') {
						errorMessage = 'Build request timed out. The application generation took too long. Please try with a simpler description or try again later.';
					} else if (error.message.includes('Service temporarily unavailable')) {
						errorMessage = 'Service is temporarily unavailable due to billing limits. Concept preview was shown instead.';
						setNeuralMode('demo');
						setLoadingProgress(100);
						return; // Exit early for fallback mode
					} else if (error.message.includes('Service configuration error')) {
						errorMessage = 'Service configuration issue. Please contact support. Concept preview available.';
					} else if (error.message.includes('Failed to fetch')) {
						errorMessage = 'Network error occurred. Please check your connection and try again.';
					} else if (error.message.includes('Failed to create chat')) {
						errorMessage = 'Server error occurred during build. Please try again.';
					}
				}

				// Show error to user through neural mode
				setNeuralMode('error');
				setLoadingProgress(0);

				// You could also add a toast notification or other UI feedback here
				console.error('Build error:', errorMessage);
			} finally {
				clearInterval(progressInterval);
				setIsLoading(false);
				setActiveProcesses(prev => Math.max(0, prev - 1));
			}
		} else if (cmd === 'spawn') {
			const windowType = args[0] as 'process' | 'monitor' | 'code' | 'preview';
			if (!windowType) return;

			posthog.capture('window-spawned-manually', {
				window_type: windowType,
			});
			addLog('info', 'api', `Analytics: window-spawned-manually (${windowType})`);

			addLog('info', 'user', `Spawn command: creating ${windowType} window`);

			const positions = {
				process: { x: 100, y: 100 },
				monitor: { x: 300, y: 150 },
				code: { x: 500, y: 200 },
				preview: { x: 200, y: 250 }
			};

			const sizes = {
				process: { width: 500, height: 400 },
				monitor: { width: 450, height: 350 },
				code: { width: 900, height: 700 },
				preview: { width: 850, height: 650 }
			};

			createWindow({
				title: `${windowType.toUpperCase()}_${Date.now().toString().slice(-4)}`,
				type: windowType,
				position: positions[windowType],
				size: sizes[windowType],
				isMinimized: false,
				isMaximized: false,
				data: windowType === 'code' && currentChat ? { files: createCodeFiles(currentChat.files) } :
					  windowType === 'preview' && currentChat ? {
					  	url: currentChat.demo,
					  	chatData: {
					  		id: currentChat.id,
					  		demo: currentChat.demo,
					  		description: 'Manual spawn',
					  		timestamp: new Date(),
					  		files: currentChat.files
					  	}
					  } : {}
			});
		} else if (cmd === 'kill') {
			const windowId = args[0];
			if (!windowId) return;

			// Find window by ID or title
			const windowToKill = windows.find(w =>
				w.id === windowId ||
				w.title === windowId ||
				w.title.toLowerCase().includes(windowId.toLowerCase()) ||
				w.id.includes(windowId)
			);

			if (windowToKill) {
				closeWindow(windowToKill.id);
			}
		} else if (cmd === 'focus') {
			const windowId = args[0];
			if (!windowId) return;

			// Find window by ID or title
			const windowToFocus = windows.find(w =>
				w.id === windowId ||
				w.title === windowId ||
				w.title.includes(windowId.toUpperCase()) ||
				w.id.includes(windowId)
			);

			if (windowToFocus) {
				focusWindow(windowToFocus.id);
			}
		} else if (cmd === 'split') {
			const direction = args[0] || 'horizontal';
			if (['horizontal', 'vertical'].includes(direction) && focusedWindowId) {
				addLog('info', 'user', `Split command: creating ${direction} terminal split`);
				splitWindow(focusedWindowId, direction as 'horizontal' | 'vertical');
				addLog('success', 'window', `${direction.charAt(0).toUpperCase() + direction.slice(1)} split created`);
			}
		} else if (cmd === 'closepane') {
			const windowId = args[0];
			const paneIndex = parseInt(args[1]);
			if (windowId && !isNaN(paneIndex)) {
				addLog('info', 'user', `Closing pane ${paneIndex} in window ${windowId}`);
				closePane(windowId, paneIndex);
				addLog('success', 'window', 'Pane closed');
			}
		}
	};

	// Initialize with main command terminal
	useEffect(() => {
		if (!initialized) {
			addLog('info', 'system', 'System initialized');
			addLog('info', 'api', 'Analytics: PostHog tracking active');
			createWindow({
				title: 'MAIN_TERMINAL',
				type: 'command',
				position: { x: 50, y: 50 },
				size: { width: 700, height: 600 },
				isMinimized: false,
				isMaximized: false
			});

			// Auto-spawn system monitor
			setTimeout(() => {
				addLog('info', 'window', 'System monitor spawned');
				createWindow({
					title: 'SYS_MONITOR',
					type: 'monitor',
					position: { x: 800, y: 50 },
					size: { width: 450, height: 400 },
					isMinimized: false,
					isMaximized: false
				});
			}, 100);

			setInitialized(true);
		}
	}, [initialized, createWindow, addLog]);

	// Listen for postMessage from demo fallback iframe to spawn code viewer
	useEffect(() => {
		const handleMessage = (event: MessageEvent) => {
			// Handle messages from demo fallback page
			if (event.data.action === 'spawnCodeViewer' && event.data.files) {
				addLog('info', 'window', 'Spawning code viewer with demo files');
				const codeFiles = createCodeFiles(event.data.files);
				createWindow({
					title: event.data.title || 'CODE_VIEWER',
					type: 'code',
					position: { x: 250, y: 80 },
					size: { width: 900, height: 700 },
					isMinimized: false,
					isMaximized: false,
					data: { files: codeFiles }
				});
			}
		};

		window.addEventListener('message', handleMessage);
		return () => window.removeEventListener('message', handleMessage);
	}, [createWindow, addLog]);

	return (
		<CyberpunkBackground className="h-screen dark gits-theme relative overflow-hidden">
			{/* System Status Bar */}
			<div className="absolute top-0 left-0 right-0 h-10 bg-gits-dark-secondary border-b border-gits-cyan/30 flex items-center justify-between px-4 z-50">
				<div className="flex items-center gap-4">
					<h1 className="text-sm font-bold text-gits-cyan neon-text tracking-wider">
						TERMINAL v7.0
					</h1>
					<div className="flex items-center gap-3">
						<div className="px-2 py-1 bg-gits-dark border border-gits-cyan text-gits-cyan text-xs font-mono">
							WINDOWS: {windows.length}
						</div>
						<div className="px-2 py-1 bg-gits-dark border border-gits-amber text-gits-amber text-xs font-mono">
							PROC: {activeProcesses}
						</div>
					</div>
				</div>

				<div className="flex items-center gap-3">
					{currentChat && (
						<div className="px-2 py-1 bg-gits-dark border border-gits-green text-gits-green text-xs font-mono">
							LIVE: {currentChat.id.slice(0, 6).toUpperCase()}
						</div>
					)}
					<DarkModeToggle />
				</div>
			</div>

			{/* Windows */}
			<div className="absolute inset-0 pt-10">
				{windows.map(window => (
					<TerminalWindow
						key={window.id}
						window={window}
						renderPane={(paneIndex, paneType) => {
							const isPaneFocused = focusedWindowId === window.id &&
								(window.focusedPaneIndex === undefined || window.focusedPaneIndex === paneIndex);

							if (paneType === 'command') {
								return (
									<TerminalCommand
										key={`${window.id}-pane-${paneIndex}`}
										onCommand={handleTerminalCommand}
										isLoading={isLoading}
										loadingProgress={loadingProgress}
										windows={windows}
										className="h-full"
										isFocused={isPaneFocused}
										onLog={addLog}
										windowId={window.id}
										paneIndex={paneIndex}
									/>
								);
							}
							if (paneType === 'process') {
								return <ProcessMonitor key={`${window.id}-pane-${paneIndex}`} className="h-full" />;
							}
							if (paneType === 'monitor') {
								return (
									<NeuralVisualizer
										key={`${window.id}-pane-${paneIndex}`}
										isActive={true}
										mode={neuralMode}
										logs={logs}
										className="h-full"
									/>
								);
							}
							return null;
						}}
					>
						{window.type === 'command' && (
							<TerminalCommand
								onCommand={handleTerminalCommand}
								isLoading={isLoading}
								loadingProgress={loadingProgress}
								windows={windows}
								className="h-full"
								isFocused={focusedWindowId === window.id}
								onLog={addLog}
								windowId={window.id}
							/>
						)}
						{window.type === 'process' && (
							<ProcessMonitor className="h-full" />
						)}
						{window.type === 'monitor' && (
							<NeuralVisualizer
								isActive={true}
								mode={neuralMode}
								logs={logs}
								className="h-full"
							/>
						)}
						{window.type === 'code' && (
							<CodeViewer
								files={Array.isArray(window.data?.files) ? window.data.files : []}
								className="h-full"
							/>
						)}
						{window.type === 'preview' && (
							<ASCIIPreview
								url={typeof window.data?.url === 'string' ? window.data.url : undefined}
								chatData={window.data?.chatData as { id: string; demo: string; description?: string; timestamp?: Date } | undefined}
								windowId={window.id}
								className="h-full"
							/>
						)}
					</TerminalWindow>
				))}
			</div>

			{/* Window Dock */}
			<WindowDock windows={windows} />

			{/* Taskbar */}
			<div className="absolute bottom-0 left-0 right-0 h-10 bg-gits-dark-secondary border-t border-gits-cyan/30 flex items-center px-4 z-50">
				<div className="flex items-center gap-2">
					{windows.map((window, index) => (
						<div
							key={window.id}
							className={`taskbar-item px-3 py-1 text-xs cursor-pointer ${
								window.isMinimized
									? 'border-gits-cyan/40 text-gits-cyan/60'
									: 'border-gits-cyan text-gits-cyan active'
							}`}
							onClick={() => {
								if (window.isMinimized) {
									// First click: restore and bring to front
									focusWindow(window.id);
								} else if (focusedWindowId === window.id) {
									// Second click: minimize if already focused
									minimizeWindow(window.id);
								} else {
									// First click: bring to front if not focused
									focusWindow(window.id);
								}
							}}
							title={`${window.title} (Ctrl+${index + 1})`}
						>
							<span className="mr-1">{index + 1}</span>
							{window.title}
						</div>
					))}
				</div>

				<div className="ml-auto flex items-center gap-4 text-xs text-gits-cyan/60 font-mono">
					<button
						onClick={() => setShowShortcuts(!showShortcuts)}
						className="px-2 py-1 border border-gits-cyan/30 text-gits-cyan/60 hover:border-gits-cyan hover:text-gits-cyan transition-colors"
						title="Show keyboard shortcuts"
					>
						SHORTCUTS
					</button>
					<span>STATUS: {neuralMode.toUpperCase()}</span>
					<span>{new Date().toLocaleTimeString()}</span>
				</div>
			</div>

			{/* Keyboard Shortcuts Overlay */}
			{showShortcuts && (
				<div className="absolute inset-0 bg-gits-dark/80 flex items-center justify-center z-[100]">
					<div className="bg-gits-dark-secondary border-2 border-gits-cyan p-6 rounded-lg max-w-2xl w-full mx-4 max-h-[80vh] overflow-y-auto">
						<div className="flex items-center justify-between mb-4">
							<h2 className="text-xl font-bold text-gits-cyan neon-text">KEYBOARD SHORTCUTS</h2>
							<button
								onClick={() => setShowShortcuts(false)}
								className="text-gits-red hover:text-gits-red/80 text-xl"
							>
								✕
							</button>
						</div>
						<div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-mono text-sm">
							{Object.entries(shortcuts).map(([shortcut, description]) => (
								<div key={shortcut} className="flex justify-between items-center p-2 border border-gits-cyan/30">
									<span className="text-gits-amber font-bold">{shortcut}</span>
									<span className="text-gits-cyan text-right">{description}</span>
								</div>
							))}
						</div>
						<div className="mt-4 text-xs text-gits-cyan/60 text-center">
							Press ESC to close or click outside this window
						</div>
					</div>
				</div>
			)}

			{/* Scan lines and holographic effects */}
			<div className="absolute inset-0 scan-lines opacity-10 pointer-events-none" />
			<div className="absolute inset-0 holographic opacity-5 pointer-events-none" />
		</CyberpunkBackground>
	);
}

export default function Home() {
	return (
		<SystemLoggerProvider>
			<WindowManagerProvider>
				<MainTerminalInterface />
			</WindowManagerProvider>
		</SystemLoggerProvider>
	);
}
