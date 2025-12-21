interface ControlsProps {
  onMove: (dx: number, dy: number) => void;
  running: boolean;
}

export default function Controls({ onMove, running }: ControlsProps) {
  const buttonClass = "w-16 h-16 rounded-full border-none bg-linear-to-br from-white/95 to-white/75 backdrop-blur-xl shadow-[0_12px_26px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.8),0_0_0_1px_rgba(255,255,255,0.35)] text-[28px] text-[#333] font-semibold cursor-pointer transition-all duration-200 active:scale-90 hover:scale-105 hover:-translate-y-1";

  const handleClick = (dx: number, dy: number, e: React.MouseEvent) => {
    if (running) {
      onMove(dx, dy);
      (e.target as HTMLButtonElement).style.transform = 'scale(0.9)';
      setTimeout(() => {
        (e.target as HTMLButtonElement).style.transform = '';
      }, 150);
    }
  };

  return (
    <div className="absolute bottom-10 left-1/2 -translate-x-1/2 grid gap-3.5 z-10"
         style={{ 
           gridTemplateAreas: `". up ." "left . right" ". down ."`,
           gridTemplateColumns: 'repeat(3, 64px)',
           gridTemplateRows: 'repeat(3, 64px)'
         }}>
      <button 
        className={buttonClass}
        style={{ gridArea: 'up' }}
        title="Move Up"
        onClick={(e) => handleClick(0, -1, e)}
      >
        ⬆️
      </button>
      <button 
        className={buttonClass}
        style={{ gridArea: 'left' }}
        title="Move Left"
        onClick={(e) => handleClick(-1, 0, e)}
      >
        ⬅️
      </button>
      <button 
        className={buttonClass}
        style={{ gridArea: 'right' }}
        title="Move Right"
        onClick={(e) => handleClick(1, 0, e)}
      >
        ➡️
      </button>
      <button 
        className={buttonClass}
        style={{ gridArea: 'down' }}
        title="Move Down"
        onClick={(e) => handleClick(0, 1, e)}
      >
        ⬇️
      </button>
    </div>
  );
}
