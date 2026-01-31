"use client"

import { useState } from "react";

export default function Home() {
  const [isPlaying, setIsPlaying] = useState(false);

  if (isPlaying) {
    // This is your “different screen”
    return (
      <div className="w-screen h-screen bg-[#121212] flex flex-col justify-center items-center text-white">
        <div className="flex flex-col items-center gap-1">
          <div className="border-2 border-[#3a3a4c] w-13 h-13" />
          <div className="border-2 border-[#3a3a4c] w-13 h-13" />
          <div className="border-2 border-[#3a3a4c] w-13 h-13" />
          <div className="border-2 border-[#3a3a4c] w-13 h-13" />
          <div className="border-2 border-[#3a3a4c] w-13 h-13" />
          <div className="border-2 border-[#3a3a4c] w-13 h-13" />
        </div>
      </div>
    );
  }

  // Home screen
  return (
    <div>
      {/* Home Page */}
      <div className="w-screen h-screen bg-[#e3e3e1] flex flex-col justify-center items-center">
        <main className=" text-black flex flex-col items-center gap-4">
          <h1 className="font-bold text-4xl">Letterdle</h1>
          <h2 className="w-65 font-light text-2xl text-center">Get 6 chances to guess a 1-letter word.</h2>

          <div className="flex flex-row gap-2">
            <button className="text-xs font-medium px-16 py-3 border border-black rounded-full bg-[#e3e3e1]">
              <p>Log in</p>
            </button>

            <button 
              onClick={() => setIsPlaying(true)}
              className="text-xs font-medium px-16 py-3 border border-black rounded-full bg-black text-white"
            >
              <p>Play</p>
            </button>
          </div>

          <div className="flex flex-col text-center text-sm">
            <p className="font-bold">November 3, 2025</p>
            <p>No. 1598</p>
            <p>Edited by Avinh Huynh</p>
          </div>
        </main>
      </div>
    </div>

  );
}
