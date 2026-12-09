import { AssistantPanel } from '@/features/ai-assistant/AssistantPanel';

export function CompanionPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-2xl text-[#F5F3FF]">AI COMPANION</h1>
        <p className="text-xs text-[#A5A0B8] mt-0.5">
          Full-screen System interface with push-to-talk voice commands and structured actions.
        </p>
      </div>
      <AssistantPanel embedded />
    </div>
  );
}
