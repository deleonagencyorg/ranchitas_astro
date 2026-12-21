import { cmsClient } from './client';
import { cmsLocale, withSiteFilter } from './config';
import { cached, cmsFailure } from './runtime';

interface CmsMenuItem {
  id: string;
  label: string;
  href: string;
  order: number;
  parentId: string | null;
  isExternal: boolean;
}

interface CmsNavigationConfig {
  openMenuLabel: string;
  closeMenuLabel: string;
  items: CmsMenuItem[];
}

interface NavigationListResponse {
  data: CmsNavigationConfig[];
}

export interface MenuItem {
  id: string;
  text: string;
  href: string;
  isExternal: boolean;
  show?: boolean;
  submenu?: MenuItem[];
}

export interface NavigationData {
  openMenuLabel: string;
  closeMenuLabel: string;
  items: MenuItem[];
}

function withTrailingSlash(href: string): string {
  if (!href || href === '#' || /^[a-z][a-z0-9+.-]*:/i.test(href)) return href || '#';
  const hashIndex = href.indexOf('#');
  const hash = hashIndex >= 0 ? href.slice(hashIndex) : '';
  const path = hashIndex >= 0 ? href.slice(0, hashIndex) : href;
  if (!path.startsWith('/')) return href;
  const slashed = path.endsWith('/') ? path : `${path}/`;
  return `${slashed}${hash}`;
}

export function isProductsLink(href: string): boolean {
  return /\/(?:productos|products)(?:\/|$)/i.test(href);
}

export function isContactLink(href: string): boolean {
  return /\/(?:contacto|contact)(?:\/|$)/i.test(href);
}

function buildTree(items: CmsMenuItem[], parentId: string | null = null): MenuItem[] {
  return items
    .filter((item) => (item.parentId ?? null) === parentId)
    .slice()
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((item) => {
      const children = buildTree(items, item.id);
      const menuItem: MenuItem = {
        id: item.id,
        text: item.label,
        href: withTrailingSlash(item.href || '#'),
        isExternal: item.isExternal,
      };
      if (children.length) menuItem.submenu = children;
      return menuItem;
    });
}

const emptyNavigation: NavigationData = { openMenuLabel: '', closeMenuLabel: '', items: [] };

export function getNavigation(locale: string = 'es'): Promise<NavigationData> {
  const language = cmsLocale(locale);
  return cached(`navigation:${language}`, async () => {
    try {
      const response = await cmsClient.get<NavigationListResponse>(
        'v1/navigation',
        withSiteFilter({ page: 1, pageSize: 1, languageCode: language })
      );
      const config = response.data?.[0];
      if (!config) return emptyNavigation;
      return {
        openMenuLabel: config.openMenuLabel || '',
        closeMenuLabel: config.closeMenuLabel || '',
        items: buildTree(config.items ?? []),
      };
    } catch (error) {
      return cmsFailure('navigation', error, emptyNavigation);
    }
  });
}
