import type { Metadata } from 'next';
import { PlannerApp } from '@/components/planner/PlannerApp';

export const metadata: Metadata = {
  title: 'Planım — YKS Kişisel Çalışma Planlayıcısı',
  description:
    '2027 YKS için konu bazlı, önkoşul duyarlı ve deneme sonuçlarına göre uyarlanan kural tabanlı kişisel çalışma planlayıcısı.',
};

export default function PlanimPage() {
  return <PlannerApp />;
}
