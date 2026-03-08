import Link from 'next/link';

export default function Home() {
  return (
    <main className="min-h-screen bg-gray-950 flex flex-col items-center justify-center gap-8 px-4">
      {/* Title */}
      <div className="text-center">
        <h1 className="text-5xl font-black text-white tracking-tight">
          OPCG<span className="text-yellow-400">Play</span>
        </h1>
        <p className="text-gray-400 mt-2 text-lg">One Piece Card Game Simulator</p>
      </div>

      {/* Menu cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full max-w-2xl">
        <Link href="/deck-builder" className="group">
          <div className="bg-gray-900 hover:bg-gray-800 border border-gray-700 hover:border-blue-500 rounded-xl p-6 text-center transition-all">
            <div className="text-4xl mb-3">🃏</div>
            <h2 className="text-white font-bold text-lg">Deck Builder</h2>
            <p className="text-gray-500 text-sm mt-1">Browse cards and build your deck</p>
          </div>
        </Link>

        <Link href="/game/ai" className="group">
          <div className="bg-gray-900 hover:bg-gray-800 border border-gray-700 hover:border-green-500 rounded-xl p-6 text-center transition-all">
            <div className="text-4xl mb-3">🤖</div>
            <h2 className="text-white font-bold text-lg">vs AI</h2>
            <p className="text-gray-500 text-sm mt-1">Play against medium difficulty AI</p>
          </div>
        </Link>

        <Link href="/game/multiplayer" className="group">
          <div className="bg-gray-900 hover:bg-gray-800 border border-gray-700 hover:border-purple-500 rounded-xl p-6 text-center transition-all">
            <div className="text-4xl mb-3">⚔️</div>
            <h2 className="text-white font-bold text-lg">Multiplayer</h2>
            <p className="text-gray-500 text-sm mt-1">Play with a friend online</p>
          </div>
        </Link>
      </div>

      {/* Footer */}
      <p className="text-gray-700 text-xs text-center max-w-md">
        Card data sourced from the One Piece TCG community.
        ONE PIECE and all related properties are © Eiichiro Oda / Shueisha, Toei Animation, Bandai Namco Entertainment Inc.
        This is a fan project and is not affiliated with Bandai.
      </p>
    </main>
  );
}
