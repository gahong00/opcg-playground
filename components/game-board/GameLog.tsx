'use client';
import { useEffect, useRef } from 'react';

interface Props {
  log: string[];
}

export default function GameLog({ log }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [log]);

  return (
    <div className="flex flex-col h-full">
      <div className="px-3 py-2 border-b border-gray-800">
        <h3 className="text-gray-400 text-xs font-bold uppercase tracking-wider">Game Log</h3>
      </div>
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {log.map((entry, i) => (
          <p
            key={i}
            className={`text-xs leading-relaxed ${
              entry.startsWith('---') ? 'text-blue-400 font-bold' : 'text-gray-400'
            }`}
          >
            {entry}
          </p>
        ))}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
