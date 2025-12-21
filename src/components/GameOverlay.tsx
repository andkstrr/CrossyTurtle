interface GameOverlayProps {
  type: 'menu' | 'gameOver' | 'hidden';
  score?: number;
  onStart: () => void;
  onRestart: () => void;
}

export default function GameOverlay({ type, score = 0, onStart, onRestart }: GameOverlayProps) {
  if (type === 'hidden') return null;

  const handleButtonClick = (callback: () => void, e: React.MouseEvent) => {
    (e.target as HTMLButtonElement).style.transform = 'scale(0.95)';
    setTimeout(() => {
      (e.target as HTMLButtonElement).style.transform = '';
      callback();
    }, 150);
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black/65 backdrop-blur-[10px] z-20 animate-[fadeIn_0.3s_ease]">
      <div className="bg-linear-to-br from-white/95 to-white/85 rounded-3xl p-9 min-w-[320px] max-w-[520px] text-center border border-white/30 shadow-[0_24px_50px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.8)] animate-[slideIn_0.5s_ease]">
        {type === 'menu' ? (
          <>
            <h1 className="m-0 mb-4 text-[30px] text-[#333]">🐢 Crossy Turtle</h1>
            <p className="my-2.5 text-[#666] text-lg text-left">
              Selamat datang di petualangan turtle versi horizontal!
            </p>
            <ul className="mt-4 mb-6 ml-5 text-[#555] leading-relaxed text-left list-disc pl-0">
              <li>Gunakan tombol panah / WASD atau kontrol sentuh di layar.</li>
              <li>Hindari kendaraan yang datang dari atas dan bawah.</li>
              <li>Kumpulkan poin sebanyak mungkin untuk membuka speed boost.</li>
            </ul>
            <button
              onClick={(e) => handleButtonClick(onStart, e)}
              className="mt-4 px-8 py-3.5 border-none rounded-[14px] bg-linear-to-br from-[#667eea] to-[#764ba2] text-white text-base font-semibold cursor-pointer transition-all duration-200 shadow-[0_12px_24px_rgba(102,126,234,0.3)] hover:-translate-y-0.5 hover:shadow-[0_16px_28px_rgba(102,126,234,0.4)] active:translate-y-0"
            >
              🚀 Mulai Petualangan
            </button>
          </>
        ) : (
          <>
            <h1 className="m-0 mb-4 text-[30px] text-[#333]">🐢 Game Over!</h1>
            <div className="my-2.5 text-[#666] text-lg">
              <div className="my-2.5">
                Final Score: <strong>{score}</strong>
              </div>
              <div className="text-sm text-[#666]">
                {score > 50 ? '🏆 Turtle Master!' : score > 25 ? '🥉 Good Job!' : '🌱 Keep Trying!'}
              </div>
            </div>
            <button
              onClick={(e) => handleButtonClick(onRestart, e)}
              className="mt-4 px-8 py-3.5 border-none rounded-[14px] bg-linear-to-br from-[#667eea] to-[#764ba2] text-white text-base font-semibold cursor-pointer transition-all duration-200 shadow-[0_12px_24px_rgba(102,126,234,0.3)] hover:-translate-y-0.5 hover:shadow-[0_16px_28px_rgba(102,126,234,0.4)] active:translate-y-0"
            >
              🚀 Restart Game
            </button>
          </>
        )}
      </div>
    </div>
  );
}
