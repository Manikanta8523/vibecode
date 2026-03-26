/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, Volume2, VolumeX, Gamepad2, Music, Trophy } from 'lucide-react';

const GRID_SIZE = 20;
const CELL_SIZE = 100 / GRID_SIZE;

const TRACKS = [
  { id: 1, title: "Neon Drift (AI Gen)", artist: "CyberSynth", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3" },
  { id: 2, title: "Cybernetic Pulse (AI Gen)", artist: "NeuralNet", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3" },
  { id: 3, title: "Synthwave Entity (AI Gen)", artist: "AutoBeat", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3" }
];

type Point = { x: number; y: number };

const generateFood = (snake: Point[]): Point => {
  let newFood: Point;
  while (true) {
    newFood = {
      x: Math.floor(Math.random() * GRID_SIZE),
      y: Math.floor(Math.random() * GRID_SIZE)
    };
    // Ensure food doesn't spawn on the snake
    if (!snake.some(segment => segment.x === newFood.x && segment.y === newFood.y)) {
      break;
    }
  }
  return newFood;
};

export default function App() {
  // --- Game State ---
  const [snake, setSnake] = useState<Point[]>([{ x: 10, y: 10 }]);
  const [direction, setDirection] = useState<Point>({ x: 0, y: -1 });
  const [food, setFood] = useState<Point>({ x: 5, y: 5 });
  const [gameOver, setGameOver] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  
  const directionRef = useRef(direction);

  // --- Music State ---
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  // --- Game Logic ---
  const startGame = () => {
    setSnake([{ x: 10, y: 10 }]);
    setDirection({ x: 0, y: -1 });
    directionRef.current = { x: 0, y: -1 };
    setScore(0);
    setGameOver(false);
    setGameStarted(true);
    setFood(generateFood([{ x: 10, y: 10 }]));
    
    // Auto-start music if not playing
    if (!isPlaying && audioRef.current) {
      audioRef.current.play().catch(console.error);
      setIsPlaying(true);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd'].includes(e.key)) {
        e.preventDefault(); // Prevent page scrolling
      }
      
      if (gameOver || !gameStarted) return;

      const { x, y } = directionRef.current;
      
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (y !== 1) setDirection({ x: 0, y: -1 });
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (y !== -1) setDirection({ x: 0, y: 1 });
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (x !== 1) setDirection({ x: -1, y: 0 });
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (x !== -1) setDirection({ x: 1, y: 0 });
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown, { passive: false });
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameOver, gameStarted]);

  useEffect(() => {
    if (gameOver || !gameStarted) return;

    const moveSnake = () => {
      setSnake(prev => {
        const head = prev[0];
        const newHead = { x: head.x + direction.x, y: head.y + direction.y };

        // Wall collision
        if (newHead.x < 0 || newHead.x >= GRID_SIZE || newHead.y < 0 || newHead.y >= GRID_SIZE) {
          setGameOver(true);
          if (score > highScore) setHighScore(score);
          return prev;
        }

        // Self collision
        if (prev.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
          setGameOver(true);
          if (score > highScore) setHighScore(score);
          return prev;
        }

        const newSnake = [newHead, ...prev];
        
        // Food collision
        if (newHead.x === food.x && newHead.y === food.y) {
          setScore(s => s + 10);
          setFood(generateFood(newSnake));
        } else {
          newSnake.pop();
        }

        directionRef.current = direction;
        return newSnake;
      });
    };

    const intervalId = setInterval(moveSnake, 120);
    return () => clearInterval(intervalId);
  }, [direction, gameOver, gameStarted, food, score, highScore]);

  // --- Music Logic ---
  const togglePlay = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play().catch(console.error);
      }
      setIsPlaying(!isPlaying);
    }
  };

  const nextTrack = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
    setIsPlaying(true);
  };

  const prevTrack = () => {
    setCurrentTrackIndex((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
    setIsPlaying(true);
  };

  const toggleMute = () => {
    if (audioRef.current) {
      audioRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.src = TRACKS[currentTrackIndex].url;
      if (isPlaying) {
        audioRef.current.play().catch(console.error);
      }
    }
  }, [currentTrackIndex]);

  useEffect(() => {
    const audio = audioRef.current;
    const handleEnded = () => {
      setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
    };
    if (audio) {
      audio.addEventListener('ended', handleEnded);
      return () => audio.removeEventListener('ended', handleEnded);
    }
  }, []);

  return (
    <div className="min-h-screen bg-[#050505] text-gray-100 font-vt text-xl flex flex-col items-center justify-center p-4 selection:bg-[#ff00ff]/30 relative overflow-hidden">
      <div className="static-noise"></div>
      <audio ref={audioRef} />
      
      <div className="w-full max-w-lg flex flex-col gap-6 screen-tear relative z-10">
        
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-black rounded-none border-2 border-[#ff00ff] shadow-[4px_4px_0px_#00ffff]">
              <Gamepad2 className="w-6 h-6 text-[#ff00ff]" />
            </div>
            <h1 className="text-xl md:text-2xl font-pixel text-[#00ffff] glitch-text uppercase" data-text="ENTITY.SNAKE">
              ENTITY.SNAKE
            </h1>
          </div>
          
          <div className="flex gap-6 font-pixel text-xs md:text-sm">
            <div className="flex flex-col items-end">
              <span className="text-[#ff00ff] uppercase tracking-widest mb-1">CYCLES</span>
              <span className="text-[#00ffff]">{score}</span>
            </div>
            <div className="flex flex-col items-end">
              <span className="text-[#ff00ff] uppercase tracking-widest mb-1">PEAK</span>
              <span className="text-[#00ffff]">{highScore}</span>
            </div>
          </div>
        </div>

        {/* Game Board */}
        <div className="relative w-full aspect-square bg-black border-4 border-[#ff00ff] shadow-[8px_8px_0px_#00ffff] overflow-hidden">
          
          {/* Grid Background Pattern */}
          <div className="absolute inset-0 opacity-30" 
               style={{ 
                 backgroundImage: 'linear-gradient(#00ffff 1px, transparent 1px), linear-gradient(90deg, #00ffff 1px, transparent 1px)',
                 backgroundSize: `${CELL_SIZE}% ${CELL_SIZE}%`
               }}>
          </div>

          {/* Food */}
          {gameStarted && !gameOver && (
            <div 
              className="absolute bg-[#00ffff] shadow-[0_0_15px_#00ffff]"
              style={{
                left: `${food.x * CELL_SIZE}%`,
                top: `${food.y * CELL_SIZE}%`,
                width: `${CELL_SIZE}%`,
                height: `${CELL_SIZE}%`,
                transform: 'scale(0.8)'
              }}
            />
          )}

          {/* Snake */}
          {gameStarted && snake.map((segment, index) => {
            const isHead = index === 0;
            return (
              <div
                key={`${segment.x}-${segment.y}-${index}`}
                className={`absolute transition-all duration-75 ${
                  isHead 
                    ? 'bg-[#ff00ff] shadow-[0_0_15px_#ff00ff] z-10' 
                    : 'bg-[#ff00ff]/70 border border-[#00ffff]/50'
                }`}
                style={{
                  left: `${segment.x * CELL_SIZE}%`,
                  top: `${segment.y * CELL_SIZE}%`,
                  width: `${CELL_SIZE}%`,
                  height: `${CELL_SIZE}%`,
                  transform: isHead ? 'scale(1.05)' : 'scale(0.95)'
                }}
              />
            );
          })}

          {/* Overlays */}
          {!gameStarted && (
            <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center z-20">
              <h2 className="text-xl md:text-2xl font-pixel text-[#00ffff] mb-8 glitch-text text-center leading-loose" data-text="AWAITING_INPUT">AWAITING_INPUT</h2>
              <button 
                onClick={startGame}
                className="px-6 py-3 bg-black border-2 border-[#ff00ff] text-[#ff00ff] font-pixel text-xs md:text-sm uppercase hover:bg-[#ff00ff] hover:text-black hover:shadow-[4px_4px_0px_#00ffff] transition-all duration-100"
              >
                EXECUTE
              </button>
            </div>
          )}

          {gameOver && (
            <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center z-20">
              <h2 className="text-xl md:text-2xl font-pixel text-[#ff00ff] mb-4 glitch-text text-center leading-loose" data-text="FATAL_EXCEPTION">FATAL_EXCEPTION</h2>
              <p className="text-[#00ffff] font-pixel text-xs md:text-sm mb-8">DATA_HARVESTED: {score}</p>
              <button 
                onClick={startGame}
                className="px-6 py-3 bg-black border-2 border-[#00ffff] text-[#00ffff] font-pixel text-xs md:text-sm uppercase hover:bg-[#00ffff] hover:text-black hover:shadow-[4px_4px_0px_#ff00ff] transition-all duration-100"
              >
                REBOOT_SEQ
              </button>
            </div>
          )}
        </div>

        {/* Music Player */}
        <div className="w-full bg-black p-4 border-2 border-[#00ffff] shadow-[4px_4px_0px_#ff00ff] relative overflow-hidden group">
          
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="relative w-12 h-12 bg-black border-2 border-[#ff00ff] flex items-center justify-center">
                <Music className={`w-6 h-6 ${isPlaying ? 'text-[#00ffff] animate-pulse' : 'text-gray-600'}`} />
              </div>
              
              <div className="flex flex-col max-w-[140px] sm:max-w-[200px]">
                <span className="text-[10px] text-[#ff00ff] font-pixel uppercase tracking-wider mb-2">AUDIO_STREAM</span>
                <span className="text-xl text-[#00ffff] truncate">{TRACKS[currentTrackIndex].title}</span>
                <span className="text-sm text-gray-400 truncate">{TRACKS[currentTrackIndex].artist}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-4">
              <button 
                onClick={prevTrack}
                className="p-2 text-[#ff00ff] hover:bg-[#ff00ff] hover:text-black border border-transparent hover:border-[#00ffff] transition-colors"
              >
                <SkipBack className="w-5 h-5" />
              </button>
              
              <button 
                onClick={togglePlay}
                className="p-3 bg-[#00ffff] text-black border-2 border-[#00ffff] hover:bg-black hover:text-[#00ffff] transition-all"
              >
                {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
              </button>
              
              <button 
                onClick={nextTrack}
                className="p-2 text-[#ff00ff] hover:bg-[#ff00ff] hover:text-black border border-transparent hover:border-[#00ffff] transition-colors"
              >
                <SkipForward className="w-5 h-5" />
              </button>

              <div className="w-px h-8 bg-[#ff00ff] mx-1 sm:mx-2"></div>

              <button 
                onClick={toggleMute}
                className="p-2 text-[#00ffff] hover:bg-[#00ffff] hover:text-black border border-transparent hover:border-[#ff00ff] transition-colors"
              >
                {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* System Instructions */}
        <div className="w-full bg-black p-4 border-2 border-[#ff00ff] shadow-[4px_4px_0px_#00ffff] relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-full h-1 bg-[#ff00ff]/20 animate-pulse"></div>
          
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[#00ffff] font-pixel text-xs md:text-sm uppercase glitch-text" data-text="SYS_INSTR_V1.0">
              SYS_INSTR_V1.0
            </h3>
            <span className="text-[#ff00ff] font-vt text-xs animate-pulse">STATUS: ONLINE</span>
          </div>

          <div className="space-y-3 font-vt text-sm md:text-base">
            <div className="flex items-start gap-2 border-l-2 border-[#00ffff] pl-2">
              <span className="text-[#00ffff] animate-pulse">&gt;</span> 
              <span className="text-gray-300">
                <span className="text-[#ff00ff]">INPUT_OVERRIDE:</span> [W,A,S,D] OR [ARROW_KEYS] TO NAVIGATE ENTITY
              </span>
            </div>
            
            <div className="flex items-start gap-2 border-l-2 border-[#ff00ff] pl-2">
              <span className="text-[#ff00ff] animate-pulse">&gt;</span> 
              <span className="text-gray-300">
                <span className="text-[#00ffff]">OBJECTIVE:</span> ASSIMILATE DATA_PACKETS TO INCREASE CYCLES
              </span>
            </div>
            
            <div className="flex items-start gap-2 border-l-2 border-[#00ffff] pl-2">
              <span className="text-[#00ffff] animate-pulse">&gt;</span> 
              <span className="text-gray-300">
                <span className="text-red-500 glitch-text" data-text="WARNING:">WARNING:</span> AVOID BOUNDARY_COLLISION
              </span>
            </div>
            
            <div className="flex items-start gap-2 border-l-2 border-[#ff00ff] pl-2">
              <span className="text-[#ff00ff] animate-pulse">&gt;</span> 
              <span className="text-gray-300">
                <span className="text-red-500 glitch-text" data-text="WARNING:">WARNING:</span> AVOID SELF_INTERSECTION
              </span>
            </div>
          </div>
          
          <div className="mt-4 pt-2 border-t border-[#00ffff]/30 text-xs text-[#00ffff]/50 font-pixel flex justify-between">
            <span>MEM_ALLOC: OK</span>
            <span className="animate-pulse">AWAITING_EXECUTION...</span>
          </div>
        </div>

      </div>
    </div>
  );
}
