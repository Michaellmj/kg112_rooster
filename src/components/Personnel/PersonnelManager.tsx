import React, { useState, useMemo } from 'react';
import { 
  Users, 
  UserPlus, 
  Search, 
  CalendarOff, 
  Edit3, 
  Trash2, 
  Download, 
  X,
  UserCheck,
  CalendarDays
} from 'lucide-react';
import { AssignmentValue, Personnel, ServiceEvent, SkillCategory, Unavailability, ZoneOption } from '../../types/roster';
import { PersonnelModal } from './PersonnelModal';
import { MonthlyLeaveTracker } from './MonthlyLeaveTracker';
import { normalizeDate } from '../../utils/conflictDetector';
import { exportPersonnelToCSV } from '../../utils/exportUtils';
import { getServantHonor } from '../../utils/servantHonor';

interface PersonnelManagerProps {
  personnelList: Personnel[];
  events: ServiceEvent[];
  zones: ZoneOption[];
  skillCategories?: SkillCategory[];
  customRoleNames?: Record<string, string>;
  isUnlocked?: boolean;
  onRequireAuth?: (action: () => void, title?: string) => void;
  onSavePersonnel: (person: Personnel) => void;
  onDeletePersonnel: (personnelId: string) => void;
  onNavigateToPersonSchedule?: (personId: string) => void;
  initialEditingPersonId?: string | null;
  onClearInitialEditingPersonId?: () => void;
}

export const PersonnelManager: React.FC<PersonnelManagerProps> = ({
  personnelList,
  events,
  zones,
  skillCategories,
  customRoleNames = {},
  isUnlocked = false,
  onRequireAuth,
  onSavePersonnel,
  onDeletePersonnel,
  onNavigateToPersonSchedule,
  initialEditingPersonId,
  onClearInitialEditingPersonId,
}) => {
  const [activeTab, setActiveTab] = useState<'roster' | 'leaveTracker'>('roster');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedZoneFilter, setSelectedZoneFilter] = useState('all');
  const [selectedSkillFilter, setSelectedSkillFilter] = useState('all');
  
  // Edit & Add Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPerson, setEditingPerson] = useState<Personnel | null>(null);

  // Auto-open modal if initialEditingPersonId is provided
  React.useEffect(() => {
    if (initialEditingPersonId) {
      const found = personnelList.find((p) => p.id === initialEditingPersonId);
      if (found) {
        setEditingPerson(found);
        setIsModalOpen(true);
        onClearInitialEditingPersonId?.();
      }
    }
  }, [initialEditingPersonId, personnelList, onClearInitialEditingPersonId]);

  // Quick Apply Leave Modal State
  const [leaveModalPerson, setLeaveModalPerson] = useState<Personnel | null>(null);
  const [quickLeaveDate, setQuickLeaveDate] = useState('');
  const [quickLeaveReason, setQuickLeaveReason] = useState('出差/休假');

  // Custom Delete Confirmation Modal State
  const [personToDelete, setPersonToDelete] = useState<{ id: string; name: string } | null>(null);

  // Extract all distinct skill tags
  const allDistinctSkills = useMemo(() => {
    const set = new Set<string>();
    (personnelList || []).forEach((p) => {
      (p.skills || []).forEach((s) => set.add(s));
    });
    (skillCategories || []).forEach((cat) => {
      (cat.skills || []).forEach((s) => set.add(s));
    });
    return Array.from(set).sort();
  }, [personnelList, skillCategories]);

  // Compute serving count for each person across events
  const personnelServiceCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    personnelList.forEach((p) => {
      counts[p.id] = 0;
    });

    events.forEach((evt) => {
      Object.values(evt.assignments || {}).forEach((rawAssign) => {
        const a = rawAssign as AssignmentValue | null;
        if (a && a.type === 'person' && a.id && counts[a.id] !== undefined) {
          counts[a.id]++;
        }
      });
    });

    return counts;
  }, [events, personnelList]);

  // Filter personnel list
  const filteredPersonnel = useMemo(() => {
    return personnelList.filter((p) => {
      if (selectedZoneFilter !== 'all' && p.zone !== selectedZoneFilter) return false;
      if (selectedSkillFilter !== 'all' && !p.skills.includes(selectedSkillFilter)) return false;
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase();
        const matchesName = p.name.toLowerCase().includes(term);
        const matchesEn = p.englishName?.toLowerCase().includes(term);
        const matchesSkills = p.skills.some((s) => s.toLowerCase().includes(term));
        if (!matchesName && !matchesEn && !matchesSkills) return false;
      }
      return true;
    });
  }, [personnelList, selectedZoneFilter, selectedSkillFilter, searchTerm]);

  const handleEdit = (person: Personnel) => {
    const doEdit = () => {
      setEditingPerson(person);
      setIsModalOpen(true);
    };
    if (onRequireAuth) {
      onRequireAuth(doEdit, '编辑服侍人员档案');
    } else {
      doEdit();
    }
  };

  const handleAddNew = () => {
    const doAdd = () => {
      setEditingPerson(null);
      setIsModalOpen(true);
    };
    if (onRequireAuth) {
      onRequireAuth(doAdd, '新增服侍人员');
    } else {
      doAdd();
    }
  };

  const handleOpenLeaveModal = (person: Personnel) => {
    // Leave application does not require admin unlock/password
    setLeaveModalPerson(person);
    setQuickLeaveDate('');
    setQuickLeaveReason('出差/休假');
  };

  const handleSaveQuickLeave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveModalPerson || !quickLeaveDate) return;

    const exists = (leaveModalPerson.unavailabilities || []).some(
      (u) => normalizeDate(u.date) === normalizeDate(quickLeaveDate)
    );

    if (exists) {
      alert(`【${leaveModalPerson.name}】在 ${quickLeaveDate} 已存在请假记录！`);
      return;
    }

    const newUnavail: Unavailability = {
      id: `unavail_${Date.now()}`,
      date: quickLeaveDate,
      reason: quickLeaveReason.trim() || '个人事假',
    };

    const updatedPerson: Personnel = {
      ...leaveModalPerson,
      unavailabilities: [...(leaveModalPerson.unavailabilities || []), newUnavail],
    };

    onSavePersonnel(updatedPerson);
    setLeaveModalPerson(null);
  };

  const handleDeleteClick = (person: Personnel) => {
    const doDelete = () => {
      setPersonToDelete({ id: person.id, name: person.name });
    };
    if (onRequireAuth) {
      onRequireAuth(doDelete, '删除服侍人员档案');
    } else {
      doDelete();
    }
  };

  const handleConfirmDelete = () => {
    if (!personToDelete) return;
    onDeletePersonnel(personToDelete.id);
    setPersonToDelete(null);
  };

  return (
    <div className="flex flex-col h-full bg-slate-100 dark:bg-slate-950 p-2 sm:p-4 space-y-3">
      
      {/* Header Toolbar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 sm:p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        
        {/* Left: View Tabs */}
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
            <button
              onClick={() => setActiveTab('roster')}
              className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all flex items-center gap-1.5 ${
                activeTab === 'roster'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>服侍人员总表 ({personnelList.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('leaveTracker')}
              className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all flex items-center gap-1.5 ${
                activeTab === 'leaveTracker'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
              }`}
            >
              <CalendarOff className="w-3.5 h-3.5" />
              <span>请假与不可服侍统计</span>
            </button>
          </div>
        </div>

        {/* Right: Actions (Hidden when locked) */}
        {isUnlocked && (
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => exportPersonnelToCSV(personnelList)}
              className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors border border-slate-200 dark:border-slate-700"
              title="导出全部服侍人员名单 CSV"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">导出名单</span>
            </button>

            <button
              onClick={handleAddNew}
              className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-black flex items-center gap-1.5 shadow-xs transition-colors"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>新增服侍人员</span>
            </button>
          </div>
        )}
      </div>

      {/* Main Content Area */}
      {activeTab === 'leaveTracker' ? (
        <MonthlyLeaveTracker
          personnelList={personnelList}
          events={events}
          onSavePersonnel={onSavePersonnel}
          onRequireAuth={onRequireAuth}
        />
      ) : (
        <div className="flex-1 flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs overflow-hidden">
          
          {/* Filters Bar */}
          <div className="p-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex flex-wrap items-center gap-2.5">
            {/* Search Input */}
            <div className="relative min-w-[200px] flex-1 sm:flex-initial">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="搜索姓名、英文名或技能..."
                className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-xs placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
              />
            </div>

            {/* Zone Filter */}
            <select
              value={selectedZoneFilter}
              onChange={(e) => setSelectedZoneFilter(e.target.value)}
              className="px-3 py-1.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="all">全部所属小区</option>
              {zones.map((z) => (
                <option key={z.id} value={z.name}>
                  {z.name} 小区
                </option>
              ))}
            </select>

            {/* Skill Filter */}
            <select
              value={selectedSkillFilter}
              onChange={(e) => setSelectedSkillFilter(e.target.value)}
              className="px-3 py-1.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="all">全部技能岗位 ({allDistinctSkills.length})</option>
              {allDistinctSkills.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          {/* Table Container - Optimized for Mobile & Tablet */}
          <div className="flex-1 overflow-x-auto w-full">
            <table className="w-full min-w-[760px] border-collapse text-xs text-left">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 font-extrabold uppercase text-[11px] whitespace-nowrap">
                  <th className="py-2.5 px-3 w-44">服侍人员</th>
                  <th className="py-2.5 px-3 w-24">所属小区</th>
                  <th className="py-2.5 px-3 min-w-[160px]">胜任岗位与技能</th>
                  <th className="py-2.5 px-3 text-center w-28">累计事奉</th>
                  <th className="py-2.5 px-3 min-w-[180px]">近期请假记录</th>
                  <th className="py-2.5 px-3 text-right w-36">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                {filteredPersonnel.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      未找到符合筛选条件的服侍人员
                    </td>
                  </tr>
                ) : (
                  filteredPersonnel.map((person) => {
                    const honor = getServantHonor(personnelServiceCounts[person.id] || 0);
                    const leavesCount = (person.unavailabilities || []).length;

                    return (
                      <tr
                        key={person.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        {/* Name & English & Gender */}
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-1.5 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => onNavigateToPersonSchedule?.(person.id)}
                              className="font-extrabold text-slate-900 dark:text-white text-xs hover:text-indigo-600 dark:hover:text-indigo-400 hover:underline text-left cursor-pointer transition-colors"
                              title={`点击查看 ${person.name} 的个人服侍日程`}
                            >
                              {person.name}
                            </button>
                            {person.englishName && (
                              <span className="text-[11px] text-slate-400 whitespace-nowrap">
                                ({person.englishName})
                              </span>
                            )}
                            <span className={`text-[10px] px-1 rounded font-bold shrink-0 ${
                              person.gender === 'F' ? 'bg-pink-100 text-pink-700 dark:bg-pink-950 dark:text-pink-300' : 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                            }`}>
                              {person.gender === 'F' ? '姐妹' : '弟兄'}
                            </span>
                          </div>
                        </td>

                        {/* Zone */}
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span className="px-2 py-0.5 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 rounded font-bold text-[11px] whitespace-nowrap">
                            {person.zone} 小区
                          </span>
                        </td>

                        {/* Skills */}
                        <td className="py-2.5 px-3">
                          <div className="flex flex-wrap gap-1">
                            {Array.from(new Set(person.skills || [])).map((s, sIdx) => (
                              <span
                                key={`${person.id}-${s}-${sIdx}`}
                                className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded text-[10.5px] font-semibold whitespace-nowrap"
                              >
                                {s}
                              </span>
                            ))}
                          </div>
                        </td>

                        {/* Serving Count & Honor */}
                        <td className="py-2.5 px-3 text-center whitespace-nowrap">
                          <div className="inline-flex flex-col items-center whitespace-nowrap">
                            <span className="font-black text-slate-900 dark:text-white text-xs">
                              {personnelServiceCounts[person.id] || 0} 次
                            </span>
                            <span className={`text-[9.5px] px-1.5 py-0.2 rounded-full font-bold border mt-0.5 whitespace-nowrap ${honor.colorClass}`}>
                              {honor.badge} {honor.title}
                            </span>
                          </div>
                        </td>

                        {/* Leaves */}
                        <td className="py-2.5 px-3">
                          {leavesCount > 0 ? (
                            <div className="space-y-1 text-[11px]">
                              {person.unavailabilities?.slice(0, 2).map((u) => (
                                <div key={u.id} className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900/60 rounded text-rose-700 dark:text-rose-300 font-medium whitespace-nowrap mr-1">
                                  <span className="font-mono font-bold">{u.date}</span>
                                  <span className="text-rose-600/80 dark:text-rose-400/80">({u.reason || '事假'})</span>
                                </div>
                              ))}
                              {leavesCount > 2 && (
                                <span className="text-[10px] text-slate-400 font-medium ml-1 whitespace-nowrap">
                                  另有 {leavesCount - 2} 条...
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-400 text-[11px] whitespace-nowrap">全勤无请假</span>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="py-2.5 px-3 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleOpenLeaveModal(person)}
                              className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-[11px] font-bold shadow-xs transition-colors flex items-center gap-1 shrink-0"
                              title="申请请假 (无需管理员密码)"
                            >
                              <CalendarOff className="w-3 h-3" />
                              <span>申请请假</span>
                            </button>

                            {isUnlocked && (
                              <>
                                <button
                                  onClick={() => handleEdit(person)}
                                  className="p-1.5 text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 rounded hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                  title="编辑服侍人员档案"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>

                                <button
                                  onClick={() => handleDeleteClick(person)}
                                  className="p-1.5 text-slate-400 hover:text-rose-600 rounded hover:bg-rose-50 dark:hover:bg-rose-950 transition-colors"
                                  title="删除此服侍人员"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Edit & Add Personnel Modal */}
      {isModalOpen && (
        <PersonnelModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSave={onSavePersonnel}
          initialPersonnel={editingPerson}
          zones={zones}
          skillCategories={skillCategories}
        />
      )}

      {/* Quick Leave Modal */}
      {leaveModalPerson && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-md overflow-hidden text-slate-900 dark:text-slate-100">
            <div className="p-4 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <h3 className="font-extrabold text-sm flex items-center gap-1.5">
                <CalendarOff className="w-4 h-4 text-rose-600" />
                <span>申请请假 · {leaveModalPerson.name}</span>
              </h3>
              <button
                onClick={() => setLeaveModalPerson(null)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveQuickLeave} className="p-4 space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1">请假日期 (不可服侍日期)</label>
                <input
                  type="date"
                  value={quickLeaveDate}
                  onChange={(e) => setQuickLeaveDate(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg font-bold"
                />
              </div>

              <div>
                <label className="block font-bold mb-1">请假事由 / 备注</label>
                <input
                  type="text"
                  value={quickLeaveReason}
                  onChange={(e) => setQuickLeaveReason(e.target.value)}
                  placeholder="例如：家庭聚会、出差、身体欠佳等"
                  className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setLeaveModalPerson(null)}
                  className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 rounded-lg font-semibold"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-bold"
                >
                  提交请假申请
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {personToDelete && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-sm p-4 text-slate-900 dark:text-slate-100 space-y-3">
            <h4 className="font-extrabold text-base text-rose-600">确认删除服侍人员</h4>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              确定要删除服侍人员 <span className="font-bold text-slate-900 dark:text-white">【{personToDelete.name}】</span> 吗？删除后该人员将从名单中移除。
            </p>
            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                onClick={() => setPersonToDelete(null)}
                className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs font-semibold"
              >
                取消
              </button>
              <button
                onClick={handleConfirmDelete}
                className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold"
              >
                确认删除
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
