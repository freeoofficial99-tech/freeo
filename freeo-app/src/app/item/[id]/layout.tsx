import { Metadata } from 'next';

type Props = {
  params: { id: string };
};

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === 'true';

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const itemId = params.id;

  // Note: With mock data (localStorage), metadata generation doesn't work on server-side.
  // This will work properly once deployed with Supabase.
  if (USE_MOCK) {
    return {
      title: 'Free Item | Freeo',
      description: 'Give what you don\'t need. Take what you do. Everything here is free.',
      openGraph: {
        title: 'Free Item | Freeo',
        description: 'Community giving platform. Find free items near you.',
        images: [{ url: '/og-default.png', width: 1200, height: 630, alt: 'Freeo' }],
        type: 'website',
        siteName: 'Freeo',
      },
      twitter: {
        card: 'summary_large_image',
        title: 'Free Item | Freeo',
        description: 'Community giving platform. Find free items near you.',
        images: ['/og-default.png'],
      },
    };
  }

  // Production path (Supabase) - will work after deployment
  try {
    // TODO: Implement Supabase item fetch for metadata
    // const { data: item } = await supabase
    //   .from('items')
    //   .select('title, condition, locality, images')
    //   .eq('id', itemId)
    //   .single();

    return {
      title: 'Free Item | Freeo',
      description: 'Give what you don\'t need. Take what you do.',
    };
  } catch (error) {
    console.error('Error generating metadata:', error);
    return {
      title: 'Freeo - Give what you don\'t need. Take what you do.',
      description: 'Community giving platform. Everything here is free.',
    };
  }
}

export default function ItemLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
