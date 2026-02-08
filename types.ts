
export type GameStatus = 'START' | 'PLAYING' | 'GAMEOVER';

export interface Block {
  id: number;
  x: number;
  y: number;
  width: number;
  color: string;
}

export interface GameState {
  status: GameStatus;
  score: number;
  highScore: number;
  placedBlocks: Block[];
  currentBlock: {
    x: number;
    width: number;
    direction: number;
  };
}
