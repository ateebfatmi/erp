import React from 'react';
import { BookOpen, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { LessonPlanManager } from '@/components/modules/academics/lesson-plan-manager';

export default async function TeacherLessonPlansPage() {
  const auth = await getVerifiedAuthContext();
  const initialPlans = await repository.getNepLessonPlans(auth.tenantId);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-blue-600" />
            NEP 2020 Pedagogical Lesson Planner & Micro-Plans
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Formulate competency-based lesson plans with Bloom&apos;s Taxonomy HOTS, experiential labs, CBSE Art Integration, and CWSN accommodations.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Badge className="bg-blue-100 text-blue-800 border-blue-200 flex items-center gap-1">
            <Sparkles className="h-3.5 w-3.5" />
            NEP 2020 / NCF-SE 2023 Compliant
          </Badge>
        </div>
      </div>

      {/* Main Interactive Suite */}
      <LessonPlanManager role="teacher" initialPlans={initialPlans} />
    </div>
  );
}
