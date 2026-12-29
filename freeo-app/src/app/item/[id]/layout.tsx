import type { Metadata } from 'next';

type Props = {
  params: Promise<{ id: string }>;
};

const DEFAULT_TITLE = 'Free Item | Freeo';
const DEFAULT_DESCRIPTION = "Give what you don't need. Take what you do. Everything here is free.";

function metadata(title: string, description: string, image?: string): Metadata {
  const images = image ? [{ url: image, alt: title }] : undefined;
  return {
    title,
    description,
    openGraph: { title, description, images, type: 'website', siteName: 'Freeo' },
    twitter: { card: image ? 'summary_large_image' : 'summary', title, description, images },
  };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  // Demo listings live in the browser, so the server cannot describe them.
  if (process.env.NEXT_PUBLIC_USE_MOCK === 'true') return metadata(DEFAULT_TITLE, DEFAULT_DESCRIPTION);

  try {
    const { id } = await params;
    const { env } = await import('cloudflare:workers');
    // Public columns only.
    const item = await env.DB.prepare(
      `SELECT title, condition, locality, json_extract(images, '$[0]') AS image FROM items
       WHERE (id = ?1 OR short_code = ?1) AND status <> 'hidden'`
    )
      .bind(id)
      .first<{ title: string; condition: string; locality: string; image: string | null }>();
    if (!item) return metadata(DEFAULT_TITLE, DEFAULT_DESCRIPTION);
    return metadata(
      `${item.title} - Free | Freeo`,
      `Free in ${item.locality}. Condition: ${item.condition}.`,
      item.image ?? undefined
    );
  } catch (error) {
    console.error(JSON.stringify({ message: 'item metadata failed', error: String(error) }));
    return metadata(DEFAULT_TITLE, DEFAULT_DESCRIPTION);
  }
}

export default function ItemLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
