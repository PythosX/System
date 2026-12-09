import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useSystemQueries } from '@/hooks/useSystemData';

export function InsightsPage() {
  const { tasksQuery, goalsQuery, examQuery } = useSystemQueries();
  const tasks = tasksQuery.data || [];
  const goals = goalsQuery.data || [];
  const examData = examQuery.data;

  const taskPriorityData = [
    { name: 'Critical', count: tasks.filter((t) => t.priority === 'critical').length },
    { name: 'High', count: tasks.filter((t) => t.priority === 'high').length },
    { name: 'Normal', count: tasks.filter((t) => t.priority === 'normal').length },
    { name: 'Low', count: tasks.filter((t) => t.priority === 'low').length },
  ];

  const subjectData = (examData?.subjects || []).map((s) => {
    const subTopics = (examData?.topics || []).filter((t) => t.subject_id === s.id);
    const done = subTopics.filter((t) => t.status === 'completed').length;
    return {
      name: s.name,
      completed: done,
      remaining: Math.max(0, subTopics.length - done),
    };
  });

  const completedTasks = tasks.filter((t) => t.status === 'completed').length;
  const completedSessions = (examData?.studySessions || []).filter((s) => s.status === 'completed').length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl text-[#F5F3FF]">INSIGHTS &amp; REPORTS</h1>
        <p className="text-xs text-[#A5A0B8] mt-0.5">
          All metrics are computed from your saved quests, goals, and study sessions.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="system-panel rounded-2xl p-5">
          <p className="text-xs font-data text-[#A5A0B8]">Quest Completion Rate</p>
          <p className="font-display text-2xl text-[#34D399] mt-2">
            {tasks.length > 0 ? `${Math.round((completedTasks / tasks.length) * 100)}%` : '0%'}
          </p>
          <p className="text-[11px] text-[#716B86] mt-1">
            {completedTasks} of {tasks.length} quests completed
          </p>
        </div>

        <div className="system-panel rounded-2xl p-5">
          <p className="text-xs font-data text-[#A5A0B8]">Average Goal Progress</p>
          <p className="font-display text-2xl text-[#9B72FF] mt-2">
            {goals.length > 0
              ? `${Math.round(goals.reduce((s, g) => s + g.progress, 0) / goals.length)}%`
              : '0%'}
          </p>
          <p className="text-[11px] text-[#716B86] mt-1">{goals.length} total mission(s)</p>
        </div>

        <div className="system-panel rounded-2xl p-5">
          <p className="text-xs font-data text-[#A5A0B8]">Study Missions Completed</p>
          <p className="font-display text-2xl text-[#35D9F5] mt-2">{completedSessions}</p>
          <p className="text-[11px] text-[#716B86] mt-1">
            Out of {(examData?.studySessions || []).length} planned
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="system-panel rounded-2xl p-5 space-y-4">
          <h2 className="font-display text-sm text-[#F5F3FF]">QUESTS BY PRIORITY</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={taskPriorityData}>
                <XAxis dataKey="name" stroke="#A5A0B8" fontSize={12} />
                <YAxis allowDecimals={false} stroke="#A5A0B8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#141426',
                    borderColor: 'rgba(155, 114, 255, 0.35)',
                    borderRadius: '12px',
                    color: '#F5F3FF',
                  }}
                />
                <Bar dataKey="count" fill="#9B72FF" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="system-panel rounded-2xl p-5 space-y-4">
          <h2 className="font-display text-sm text-[#F5F3FF]">SUBJECT TOPIC PROGRESS</h2>
          {subjectData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-xs text-[#A5A0B8]">
              Configure Exam Mode in Training Room to view subject analytics.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={subjectData}>
                  <XAxis dataKey="name" stroke="#A5A0B8" fontSize={12} />
                  <YAxis allowDecimals={false} stroke="#A5A0B8" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#141426',
                      borderColor: 'rgba(53, 217, 245, 0.35)',
                      borderRadius: '12px',
                      color: '#F5F3FF',
                    }}
                  />
                  <Bar dataKey="completed" stackId="a" fill="#35D9F5" name="Completed" />
                  <Bar dataKey="remaining" stackId="a" fill="#1B1930" name="Remaining" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
