'use client';

import { CATEGORIES } from '@/lib/utils';

interface CategoryBarProps {
  selected: string;
  onSelect: (category: string) => void;
}

export default function CategoryBar({ selected, onSelect }: CategoryBarProps) {
  return (
    <nav aria-label="Categories" className="sticky top-0 z-40 border-b border-border bg-white md:top-16">
      <div className="no-scrollbar mx-auto flex max-w-7xl gap-2 overflow-x-auto px-4 py-2.5 sm:px-6 lg:px-8">
        {CATEGORIES.map((category) => (
          <button
            key={category}
            type="button"
            aria-pressed={selected === category}
            onClick={() => onSelect(category)}
            className={`min-h-11 shrink-0 whitespace-nowrap rounded-full border px-4 text-sm font-medium transition-colors ${
              selected === category
                ? 'border-primary bg-primary text-white'
                : 'border-border bg-white text-text-primary hover:bg-hero'
            }`}
          >
            {category}
          </button>
        ))}
      </div>
    </nav>
  );
}
