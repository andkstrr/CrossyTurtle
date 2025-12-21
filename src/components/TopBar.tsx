interface TopBarProps {
  score: number;
  lives: number;
}

export default function TopBar({ score, lives }: TopBarProps) {
  return (
    <div className="absolute top-5 left-1/2 -translate-x-1/2 w-[min(90vw,560px)] flex justify-between items-center px-6 py-3 rounded-[20px] bg-white/15 border border-white/25 backdrop-blur-xl text-white font-semibold z-10 shadow-[0_2px_4px_rgba(0,0,0,0.3)]">
      <div>🏆 Score: {score}</div>
      <div>❤️ Lives: {lives}</div>
    </div>
  );
}
