export default function Loading() {
  return (
    <div className="h-screen bg-background flex items-center justify-center">
      <div className="text-center space-y-4">
        <div className="relative w-16 h-16 mx-auto">
          <div className="absolute inset-0 border-4 border-gits-cyan/20 rounded-full"></div>
          <div className="absolute inset-0 border-4 border-gits-cyan border-t-transparent rounded-full animate-spin"></div>
        </div>
        <div className="text-gits-cyan font-mono">
          <div className="text-lg font-bold neon-text">Terminal v7.0</div>
          <div className="text-sm text-gits-cyan/60 mt-2">Initializing system...</div>
        </div>
      </div>
    </div>
  );
}