import { getEvery } from './client';
import { cmsLocale, withSiteFilter } from './config';
import { cached, cmsFailure } from './runtime';

export interface CmsNewsItem {
  id: string;
  title: string;
  slug?: string;
  subtitle?: string;
  image?: string;
  imageMobile?: string;
  video?: string;
  gallery?: string[];
  content?: string;
  excerpt?: string;
  category?: string;
  tags?: string[];
  author?: string;
  publishedAt?: string | null;
  isPublished?: boolean;
  isFeatured?: boolean;
  languageCode?: string;
}

export function getAllNews(locale: string = 'es'): Promise<CmsNewsItem[]> {
  const language = cmsLocale(locale);
  return cached(`news:${language}`, async () => {
    try {
      return getEvery<CmsNewsItem>(
        'v1/news',
        withSiteFilter({ languageCode: language, isPublished: true })
      );
    } catch (error) {
      return cmsFailure('news', error, []);
    }
  });
}

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  summary?: string;
  content?: string;
  image?: string;
  image_banner?: string;
  imageMobile?: string;
  video?: string;
  gallery?: string[];
  category?: string;
  tags?: string[];
  author?: string;
  published_date: string;
}

export function toBlogPost(item: CmsNewsItem): BlogPost {
  const slug = item.slug || item.id;
  return {
    id: slug,
    slug,
    title: item.title,
    subtitle: item.subtitle,
    summary: item.excerpt,
    content: item.content,
    image: item.image,
    image_banner: item.image,
    imageMobile: item.imageMobile,
    video: item.video || undefined,
    gallery: item.gallery,
    category: item.category,
    tags: item.tags,
    author: item.author,
    published_date: item.publishedAt ? item.publishedAt.slice(0, 10) : '',
  };
}

export async function getBlogPosts(locale: string): Promise<BlogPost[]> {
  return (await getAllNews(locale)).map(toBlogPost);
}
