import { getSettings } from "@/services/settings";
import { PageHeader } from "@/components/dashboard/app-shell";
import { SettingsForm } from "@/components/admin/settings-form";
import { GlassCard } from "@/components/ui/card";

export const metadata = { title: "Настройки" };

export default async function AdminSettingsPage() {
  const settings = await getSettings();
  return (
    <>
      <PageHeader title="Настройки безопасности" subtitle="Правила доступа, действующие для всех учеников" />
      <GlassCard className="max-w-3xl p-6 sm:p-8">
        <SettingsForm settings={settings} />
      </GlassCard>
    </>
  );
}
