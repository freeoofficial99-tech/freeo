'use client';

import { CATEGORIES } from '@/lib/utils';

interface CategoryBarProps {
  selected: string;
  onSelect: (category: string) => void;
}

export default function CategoryBar({ selected, onSelect }: CategoryBarProps) {
  return (
    <div className="bg-white border-b border-border overflow-x-auto sticky top-16 z-40 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex space-x-2 py-4 overflow-x-auto scrollbar-hide">
          {CATEGORIES.map((category) => (
            <button
              key={category}
              onClick={() => onSelect(category)}
              className={`px-5 py-2.5 rounded-full whitespace-nowrap text-sm font-semibold transition-all transform hover:scale-105 ${
                selected === category
                  ? 'bg-primary text-white shadow-md'
                  : 'bg-background text-text-muted hover:bg-accent/20 hover:text-text-primary border border-border'
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
