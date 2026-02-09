// Re-export shared components for convenience
// Admin pages can import from either @/app/shared/components or @/app/admin/components
export { default as DataTable } from '../../../shared/components/Table/DataTable';
export { default as StatCard } from '../../../shared/components/Cards/StatCard';
export { default as InputField } from '../../../shared/components/Forms/InputField';
export { default as SelectBox } from '../../../shared/components/Forms/SelectBox';

// Legacy admin-specific components (if needed)
export { default as AdminTable } from './AdminTable';
export { default as AdminStatsCard } from './AdminStatsCard';
export { default as AdminPageTemplate } from './AdminPageTemplate';

