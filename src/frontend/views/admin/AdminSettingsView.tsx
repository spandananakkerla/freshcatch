import SettingsForm from "@/frontend/components/admin/SettingsForm";
import type { AdminSettings } from "@/shared/types/admin";

export default function AdminSettingsView({ settings }: { settings: AdminSettings }) {
  return (
    <>
      <div className="ttl"><h1>Slots and settings</h1><p>{settings.store.name}. The slot limit is how many orders one delivery slot takes. The most specific setting wins: the slot&apos;s own limit, then the store&apos;s, then the one for all stores.</p></div>
      <SettingsForm key={JSON.stringify(settings)} settings={settings} />
    </>
  );
}
