import { Leaf } from 'lucide-react';

export default function FreeBanner() {
  return (
    <div className="bg-hero border-b-2 border-accent/30 relative overflow-hidden">
      {/* Decorative background pattern */}
      <div className="absolute inset-0 opacity-5">
        <div className="absolute top-10 left-10 w-32 h-32 bg-primary rounded-full blur-3xl"></div>
        <div className="absolute bottom-10 right-10 w-40 h-40 bg-accent rounded-full blur-3xl"></div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 relative">
        <div className="text-center">
          <div className="inline-flex items-center bg-primary text-white px-5 py-2 rounded-full text-sm font-semibold mb-4 shadow-sm">
            <Leaf className="w-4 h-4 mr-2" />
            Everything here is free
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-text-primary mb-4 leading-tight">
            Give what you don't need.<br />Take what you do.
          </h1>
          <p className="text-lg text-text-muted max-w-2xl mx-auto mb-6 leading-relaxed">
            Give away things gathering dust at home and discover what you really need—<br className="hidden sm:inline" />for free, nearby.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <a
              href="/#listings"
              className="bg-primary hover:bg-primary-hover text-white px-8 py-3.5 rounded-lg font-semibold transition-all shadow-sm hover:shadow-md transform hover:-translate-y-0.5"
            >
              Browse Free Items
            </a>
            <a
              href="/post"
              className="bg-white hover:bg-gray-50 border-2 border-primary text-primary px-8 py-3.5 rounded-lg font-semibold transition-all shadow-sm hover:shadow-md transform hover:-translate-y-0.5"
            >
              Post a Free Item
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
