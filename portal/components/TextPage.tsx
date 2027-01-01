import React from 'react';
import Seo from '@/components/Seo';
import Breadcrumbs from '@/components/Breadcrumbs';
import { breadcrumbSchema } from '@/lib/schema';

export default function TextPage({ title, heading, description, path, schema = [], children }: { title: string; heading: string; description: string; path: string; schema?: object[]; children: React.ReactNode }) {
  const trail = [{ label: title, href: path }];
  return (
    <>
      <Seo title={`${title} | UniqueIdeas.in`} description={description} path={path} schema={[breadcrumbSchema(trail), ...schema]} />
      <div className="wrap pt-6">
        <Breadcrumbs trail={trail} />
        <h1 className="h-page mb-6 mt-5 max-w-4xl">{heading}</h1>
        {children}
      </div>
    </>
  );
}
