
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GameStatus, Block, GameState } from './types';
import { 
  CANVAS_WIDTH, 
  BLOCK_HEIGHT, 
  INITIAL_WIDTH, 
  BASE_SPEED, 
  SPEED_INCREMENT, 
  COLORS 
} from './constants';

const App: React.FC = () => {
  const [game, setGame] = useState<GameState>({
    status: 'START',
    score: 0,
    highScore: Number(localStorage.getItem('stack-high-score')) || 0,
    placedBlocks: [],
    currentBlock: {
      x: 0,
      width: INITIAL_WIDTH,
      direction: 1,
    },
  });

  const requestRef = useRef<number>();
  const containerRef = useRef<HTMLDivElement>(null);

  const startGame = () => {
    const initialBlock: Block = {
      id: Date.now(),
      x: (CANVAS_WIDTH - INITIAL_WIDTH) / 2,
      y: 0,
      width: INITIAL_WIDTH,
      color: COLORS[0],
    };

    setGame(prev => ({
      ...prev,
      status: 'PLAYING',
      score: 0,
      placedBlocks: [initialBlock],
      currentBlock: {
        x: 0,
        width: INITIAL_WIDTH,
        direction: 1,
      },
    }));
  };

  const gameOver = () => {
    setGame(prev => {
      const newHighScore = Math.max(prev.score, prev.highScore);
      localStorage.setItem('stack-high-score', newHighScore.toString());
      return {
        ...prev,
        status: 'GAMEOVER',
        highScore: newHighScore,
      };
    });
  };

  const placeBlock = useCallback(() => {
    if (game.status !== 'PLAYING') return;

    setGame(prev => {
      const lastBlock = prev.placedBlocks[prev.placedBlocks.length - 1];
      const current = prev.currentBlock;
      
      const diff = current.x - lastBlock.x;
      const overlap = current.width - Math.abs(diff);

      if (overlap <= 0) {
        gameOver();
        return prev;
      }

      // Calculate new width and position based on overlap
      const newWidth = overlap;
      const newX = diff > 0 ? current.x : lastBlock.x;

      const newBlock: Block = {
        id: Date.now(),
        x: newX,
        y: prev.placedBlocks.length * BLOCK_HEIGHT,
        width: newWidth,
        color: COLORS[prev.placedBlocks.length % COLORS.length],
      };

      return {
        ...prev,
        score: prev.score + 1,
        placedBlocks: [...prev.placedBlocks, newBlock],
        currentBlock: {
          x: 0,
          width: newWidth,
          direction: 1,
        },
      };
    });
  }, [game.status]);

  const update = useCallback(() => {
    if (game.status === 'PLAYING') {
      setGame(prev => {
        const speed = BASE_SPEED + (prev.score * SPEED_INCREMENT);
        let nextX = prev.currentBlock.x + (prev.currentBlock.direction * speed);
        let nextDir = prev.currentBlock.direction;

        if (nextX + prev.currentBlock.width > CANVAS_WIDTH || nextX < 0) {
          nextDir *= -1;
          nextX = nextX < 0 ? 0 : CANVAS_WIDTH - prev.currentBlock.width;
        }

        return {
          ...prev,
          currentBlock: {
            ...prev.currentBlock,
            x: nextX,
            direction: nextDir,
          },
        };
      });
    }
    requestRef.current = requestAnimationFrame(update);
  }, [game.status]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(update);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [update]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        if (game.status === 'PLAYING') placeBlock();
        else startGame();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [game.status, placeBlock]);

  // Camera logic: shift the tower down as it grows
  const viewOffset = Math.max(0, (game.placedBlocks.length - 5) * BLOCK_HEIGHT);

  return (
    <div 
      className="relative w-full h-screen flex flex-col items-center justify-center overflow-hidden bg-[#050505]"
      onClick={() => game.status === 'PLAYING' ? placeBlock() : startGame()}
    >
      {/* Dynamic Background */}
      <div className="absolute inset-0 opacity-20 pointer-events-none">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_50%,#1e1b4b_0%,transparent_100%)]" />
      </div>

      {/* Score Header */}
      <div className="absolute top-12 flex flex-col items-center z-50">
        <h1 className="text-7xl font-black tracking-tighter text-white drop-shadow-[0_0_15px_rgba(255,255,255,0.3)]">
          {game.score}
        </h1>
        <p className="text-xs uppercase tracking-[0.3em] text-zinc-500 mt-2">
          Highest: {game.highScore}
        </p>
      </div>

      {/* Game Stage */}
      <div 
        ref={containerRef}
        className="relative border-x border-zinc-900 bg-zinc-950/50"
        style={{ width: CANVAS_WIDTH, height: '80vh' }}
      >
        <div 
          className="absolute bottom-0 w-full transition-transform duration-500 ease-out"
          style={{ transform: `translateY(${viewOffset}px)` }}
        >
          {/* Placed Blocks */}
          {game.placedBlocks.map((block) => (
            <div
              key={block.id}
              className="absolute border border-white/10 rounded-sm"
              style={{
                left: block.x,
                bottom: block.y,
                width: block.width,
                height: BLOCK_HEIGHT,
                backgroundColor: block.color,
                boxShadow: `0 0 20px ${block.color}44`,
              }}
            />
          ))}

          {/* Current Moving Block */}
          {game.status === 'PLAYING' && (
            <div
              className="absolute border border-white/20 rounded-sm glow-effect"
              style={{
                left: game.currentBlock.x,
                bottom: game.placedBlocks.length * BLOCK_HEIGHT,
                width: game.currentBlock.width,
                height: BLOCK_HEIGHT,
                backgroundColor: COLORS[game.placedBlocks.length % COLORS.length],
                boxShadow: `0 0 30px ${COLORS[game.placedBlocks.length % COLORS.length]}88`,
              }}
            />
          )}
        </div>
      </div>

      {/* Overlay UI */}
      {game.status !== 'PLAYING' && (
        <div className="absolute inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm transition-all">
          <div className="text-center p-8 bg-zinc-900/80 border border-zinc-800 rounded-3xl shadow-2xl scale-110">
            {game.status === 'START' ? (
              <>
                <h2 className="text-4xl font-black mb-2 text-transparent bg-clip-text bg-gradient-to-br from-white to-zinc-500">
                  NEON STACK
                </h2>
                <p className="text-zinc-400 mb-8 text-sm">Stack blocks as high as you can</p>
                <button 
                  onClick={(e) => { e.stopPropagation(); startGame(); }}
                  className="px-8 py-3 bg-white text-black font-bold rounded-full hover:bg-zinc-200 transition-colors shadow-lg active:scale-95"
                >
                  START GAME
                </button>
              </>
            ) : (
              <>
                <h2 className="text-4xl font-black mb-2 text-rose-500">GAME OVER</h2>
                <p className="text-zinc-400 mb-2 text-sm">You reached floor {game.score}</p>
                <div className="w-full h-px bg-zinc-800 my-6" />
                <button 
                  onClick={(e) => { e.stopPropagation(); startGame(); }}
                  className="px-8 py-3 bg-rose-500 text-white font-bold rounded-full hover:bg-rose-600 transition-colors shadow-lg active:scale-95"
                >
                  TRY AGAIN
                </button>
              </>
            )}
            <p className="mt-6 text-[10px] text-zinc-600 tracking-widest uppercase">
              Click or Space to Drop
            </p>
          </div>
        </div>
      )}

      {/* Decorative Grids */}
      <div className="fixed inset-0 pointer-events-none opacity-5 z-[-1]">
        <div className="absolute inset-0" style={{ backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)', backgroundSize: '50px 50px' }} />
      </div>
    </div>
  );
};

export default App;
