"use client";

import React from 'react';
import { motion, type Variants } from 'framer-motion';

// Base: card-11 do 21st. Ajustes para o HQ: hover em bg-muted (no HQ "accent" é o azul),
// variants tipados e alt/aria em português.

// --- TYPE DEFINITIONS ---
// Defines the shape of a single news item object
export interface NewsItem {
  id: string | number;
  imageUrl: string;
  title: string;
  date: string;
  source: string;
  href: string;
  /** Usada se a imagem principal não carregar (site bloqueia hotlink, etc.). */
  fallbackImageUrl?: string;
}

// Defines the props for the main component
export interface LatestNewsCardProps {
  /** The main title for the card, e.g., "Latest News" */
  title: string;
  /** The text for the "View All" link */
  viewAllText?: string;
  /** The URL for the "View All" link */
  viewAllHref?: string;
  /** An array of news items to display */
  newsItems: NewsItem[];
}

// --- FRAMER MOTION VARIANTS ---
// Animation variants for the list container to stagger children
const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

// Animation variants for each list item
const itemVariants: Variants = {
  hidden: { y: 20, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: {
      type: 'spring',
      stiffness: 100,
      damping: 10,
    },
  },
};

// Troca para o fallback se a imagem falhar, inclusive quando falha antes da hidratação.
function NewsImage({ item }: { item: NewsItem }) {
  const ref = React.useRef<HTMLImageElement>(null);
  const [src, setSrc] = React.useState(item.imageUrl);
  const fallback = () => {
    if (item.fallbackImageUrl && src !== item.fallbackImageUrl) setSrc(item.fallbackImageUrl);
  };
  React.useEffect(() => {
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0) fallback();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={ref}
      src={src}
      alt={`Imagem de ${item.title}`}
      referrerPolicy="no-referrer"
      onError={fallback}
      className="h-16 w-16 flex-shrink-0 rounded-md object-cover"
    />
  );
}

/**
 * A responsive and theme-adaptive card component to display a list of news articles.
 * Includes animations for item loading.
 */
export const LatestNewsCard: React.FC<LatestNewsCardProps> = ({
  title,
  viewAllText = 'Ver todas',
  viewAllHref = '#',
  newsItems,
}) => {
  return (
    <div className="w-full rounded-xl border bg-card p-6 text-card-foreground shadow-sm">
      {/* Card Header */}
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold">{title}</h2>
        <a
          href={viewAllHref}
          className="text-sm font-medium text-primary transition-colors hover:text-primary/80"
          aria-label="Ver todas as notícias"
        >
          {viewAllText}
        </a>
      </div>

      {/* News List */}
      <motion.ul
        className="space-y-4"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        aria-label={`Lista: ${title}`}
      >
        {newsItems.map((item) => (
          <motion.li key={item.id} variants={itemVariants}>
            <a
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center gap-4 rounded-lg p-2 transition-colors hover:bg-muted"
            >
              <NewsImage item={item} />
              <div className="flex-grow">
                <h3 className="font-medium leading-tight text-card-foreground">
                  {item.title}
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {item.date} &bull; {item.source}
                </p>
              </div>
            </a>
          </motion.li>
        ))}
      </motion.ul>
    </div>
  );
};
