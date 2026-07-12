import Shell from '@/components/shell/Shell';
import DataProvider from '@/components/providers/DataProvider';
import FirstBusinessGate from '@/components/providers/FirstBusinessGate';

export default function AppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <DataProvider>
      <Shell>
        <FirstBusinessGate>{children}</FirstBusinessGate>
      </Shell>
    </DataProvider>
  );
}
