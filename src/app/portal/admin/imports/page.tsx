import React from 'react';
import { Metadata } from 'next';
import { UnifiedImportStudio } from '@/components/modules/imports/unified-import-studio';

export const metadata: Metadata = {
  title: 'Excel Data Migration & Bulk Import Studio | VidyaOS Admin',
  description: 'Enterprise data migration hub: pre-flight validation, multi-sheet .xlsx generation, sibling matching, and zero-downtime batch insertion.',
};

export default function AdminImportsPage() {
  return <UnifiedImportStudio />;
}
