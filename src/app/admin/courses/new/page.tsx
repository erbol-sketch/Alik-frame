import { PageHeader } from "@/components/dashboard/app-shell";
import { CourseForm } from "@/components/admin/course-form";
import { GlassCard } from "@/components/ui/card";

export const metadata = { title: "Новый курс" };

export default function NewCoursePage() {
  return (
    <>
      <PageHeader title="Новый курс" />
      <GlassCard className="max-w-2xl p-6 sm:p-8">
        <CourseForm />
      </GlassCard>
    </>
  );
}
