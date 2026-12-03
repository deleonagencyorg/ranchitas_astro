import { cmsClient } from './client';
import { cmsLocale, withSiteFilter } from './config';
import { cached, cmsFailure } from './runtime';

export interface ContactFormField {
  label: string;
  placeholder: string;
  required: boolean;
}

export interface ContactFormView {
  title: string;
  contactReason: ContactFormField & { options: string[] };
  fullName: ContactFormField;
  email: ContactFormField;
  phone: ContactFormField;
  message: ContactFormField;
  submit: string;
}

export interface ContactOfficeView {
  countryCode: string;
  tab: string;
  name: string;
  address: string;
  phones: string[];
  fax?: string;
  email: string;
  mapEmbed: string;
}

export interface ContactPage {
  title: string;
  subtitle: string;
  subtitleTwo: string;
  description: string;
  email: string;
  phone: string;
  form: ContactFormView;
  officesTitle: string;
  offices: ContactOfficeView[];
  map: {
    title: string;
    description: string;
  };
}

interface CmsFormField {
  label?: string;
  placeholder?: string;
  required?: boolean;
}

interface CmsOffice {
  countryCode?: string;
  tab?: string;
  name?: string;
  address?: string;
  phones?: string[];
  fax?: string;
  email?: string;
  mapEmbed?: string;
  order?: number;
}

interface CmsContactConfig {
  title?: string;
  subtitle?: string;
  subtitleTwo?: string;
  description?: string;
  email?: string;
  phone?: string;
  form?: {
    title?: string;
    contactReason?: CmsFormField & { options?: string[] };
    fullName?: CmsFormField;
    email?: CmsFormField;
    phone?: CmsFormField;
    message?: CmsFormField;
    submit?: string;
  };
  offices?: {
    title?: string;
    locations?: CmsOffice[];
  };
  map?: {
    title?: string;
    description?: string;
  };
}

interface ContactListResponse {
  data: CmsContactConfig[];
}

function text(value?: string): string {
  return value?.trim() || '';
}

function mapField(field?: CmsFormField): ContactFormField {
  return {
    label: text(field?.label),
    placeholder: text(field?.placeholder),
    required: field?.required === true,
  };
}

function mapOffice(office: CmsOffice): ContactOfficeView | null {
  const countryCode = text(office.countryCode);
  if (!countryCode) return null;

  return {
    countryCode,
    tab: text(office.tab),
    name: text(office.name),
    address: text(office.address),
    phones: (office.phones ?? []).map(text).filter(Boolean),
    fax: text(office.fax) || undefined,
    email: text(office.email),
    mapEmbed: text(office.mapEmbed),
  };
}

function mapContactPage(config: CmsContactConfig): ContactPage {
  const form = config.form;
  const offices = (config.offices?.locations ?? [])
    .slice()
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map(mapOffice)
    .filter((office): office is ContactOfficeView => office !== null);

  return {
    title: text(config.title),
    subtitle: text(config.subtitle),
    subtitleTwo: text(config.subtitleTwo),
    description: text(config.description),
    email: text(config.email),
    phone: text(config.phone),
    form: {
      title: text(form?.title),
      contactReason: {
        ...mapField(form?.contactReason),
        options: (form?.contactReason?.options ?? []).map(text).filter(Boolean),
      },
      fullName: mapField(form?.fullName),
      email: mapField(form?.email),
      phone: mapField(form?.phone),
      message: mapField(form?.message),
      submit: text(form?.submit),
    },
    officesTitle: text(config.offices?.title),
    offices,
    map: {
      title: text(config.map?.title),
      description: text(config.map?.description),
    },
  };
}

export function getContactPage(locale: string = 'es'): Promise<ContactPage | null> {
  const language = cmsLocale(locale);
  return cached(`contact:${language}`, async () => {
    try {
      const response = await cmsClient.get<ContactListResponse>(
        'v1/contact',
        withSiteFilter({ page: 1, pageSize: 1, languageCode: language })
      );
      const config = response.data?.[0];
      return config ? mapContactPage(config) : null;
    } catch (error) {
      return cmsFailure('contact', error, null);
    }
  });
}
