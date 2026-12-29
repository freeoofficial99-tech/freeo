import Link from 'next/link';

export default function FreeBanner() {
  return (
    <section className="border-b border-accent/40 bg-hero">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 sm:px-6 sm:py-10 md:flex-row md:items-end md:justify-between lg:px-8">
        <div>
          <p className="mb-1 font-semibold text-primary">Everything here is free</p>
          <h1 className="text-[1.7rem] font-bold leading-[1.1] tracking-tight sm:text-4xl lg:text-5xl">
            Give what you don&apos;t need.
            <br />
            Take what you do.
          </h1>
          <p className="mt-3 hidden max-w-xl text-lg text-text-muted sm:block">
            Pass on things gathering dust at home, and find what you need from people nearby.
          </p>
        </div>
        <Link href="/post" className="btn btn-primary hidden md:inline-flex">Post a free item</Link>
      </div>
    </section>
  );
}
