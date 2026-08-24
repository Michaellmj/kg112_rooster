import React, { useState, useEffect } from 'react';
import { X, User, Plus, Trash2, Calendar, Check, Tag } from 'lucide-react';
import { Personnel, SkillCategory, Unavailability, ZoneOption } from '../../types/roster';
import { DEFAULT_SKILL_CATEGORIES } from '../../data/initialData';

interface PersonnelModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (personnel: Personnel) => void;
  initialPersonnel?: Personnel | null;
  zones: ZoneOption[];
  skillCategories?: SkillCategory[];
  onAddSkillToCategory?: (categoryId: string, newSkill: string) => void;
}

export const PersonnelModal: React.FC<PersonnelModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialPersonnel,
  zones,
  skillCategories: initialCategories = DEFAULT_SKILL_CATEGORIES,
  onAddSkillToCategory,
}) => {
  const [name, setName] = useState('');
  const [englishName, setEnglishName] = useState('');
  const [gender, setGender] = useState<'M' | 'F'>('M');
  const [zone, setZone] = useState('P1');
  const [skills, setSkills] = useState<string[]>([]);
  const [unavailabilities, setUnavailabilities] = useState<Unavailability[]>([]);
  const [active, setActive] = useState(true);
  const [notes, setNotes] = useState('');

  const allSkillTags = React.useMemo(() => {
    const set = new Set<string>();
    (initialCategories || []).forEach((cat) => {
      (cat.skills || []).forEach((s) => set.add(s));
    });
    skills.forEach((s) => set.add(s));
    return Array.from(set).sort();
  }, [initialCategories, skills]);

  const [customTagInput, setCustomTagInput] = useState('');

  const handleAddCustomTag = () => {
    const trimmed = customTagInput.trim();
    if (!trimmed) return;
    if (!skills.includes(trimmed)) {
      setSkills((prev) => [...prev, trimmed]);
    }
    setCustomTagInput('');
  };

  const [newLeaveDate, setNewLeaveDate] = useState('');
  const [newLeaveReason, setNewLeaveReason] = useState('请假/事假');

  useEffect(() => {
    if (initialPersonnel) {
      setName(initialPersonnel.name);
      setEnglishName(initialPersonnel.englishName || '');
      setGender(initialPersonnel.gender || 'M');
      setZone(initialPersonnel.zone);
      setSkills(initialPersonnel.skills || []);
      setUnavailabilities(initialPersonnel.unavailabilities || []);
      setActive(initialPersonnel.active !== false);
      setNotes(initialPersonnel.notes || '');
    } else {
      setName('');
      setEnglishName('');
      setGender('M');
      setZone(zones[0]?.id || 'P1');
      setSkills([]);
      setUnavailabilities([]);
      setActive(true);
      setNotes('');
    }
  }, [initialPersonnel, isOpen, zones]);

  if (!isOpen) return null;

  const toggleSkill = (skillName: string) => {
    if (skills.includes(skillName)) {
      setSkills(skills.filter((s) => s !== skillName));
    } else {
      setSkills([...skills, skillName]);
    }
  };

  const handleAddLeave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLeaveDate) return;

    const exists = unavailabilities.some((u) => u.date === newLeaveDate);
    if (exists) return;

    const newEntry: Unavailability = {
      id: `unavail_${Date.now()}`,
      date: newLeaveDate,
      reason: newLeaveReason.trim() || '个人事假',
    };

    setUnavailabilities([...unavailabilities, newEntry]);
    setNewLeaveDate('');
    setNewLeaveReason('请假/事假');
  };

  const handleRemoveLeave = (id: string) => {
    setUnavailabilities(unavailabilities.filter((u) => u.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const updated: Personnel = {
      id: initialPersonnel ? initialPersonnel.id : `p_${Date.now()}`,
      name: name.trim(),
      englishName: englishName.trim() || undefined,
      gender,
      zone,
      skills,
      unavailabilities,
      active,
      notes: notes.trim() || undefined,
      avatarColor: initialPersonnel?.avatarColor || (gender === 'M' ? 'bg-indigo-600' : 'bg-pink-600'),
    };

    onSave(updated);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 text-slate-900 dark:text-slate-100">
        
        {/* Header */}
        <div className="p-4 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-indigo-600 text-white rounded-xl">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                {initialPersonnel ? '编辑服侍人员档案' : '新增服侍人员'}
              </h3>
              <p className="text-xs text-slate-500">
                管理基本信息、技能专长及请假记录
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Form */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4 max-h-[78vh] overflow-y-auto text-xs">
          
          {/* Row 1: 姓名 & 英文名 & 性别 & 小区 */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="sm:col-span-1">
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                中文姓名 <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="例如：罗文骏"
                required
                className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-bold focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-1">
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                英文名 (选填)
              </label>
              <input
                type="text"
                value={englishName}
                onChange={(e) => setEnglishName(e.target.value)}
                placeholder="例如：Vincent"
                className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-1">
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                性别
              </label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as 'M' | 'F')}
                className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-bold focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              >
                <option value="M">弟兄 (M)</option>
                <option value="F">姐妹 (F)</option>
              </select>
            </div>

            <div className="sm:col-span-1">
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                所属小区
              </label>
              <select
                value={zone}
                onChange={(e) => setZone(e.target.value)}
                className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-bold focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              >
                {zones.map((z) => (
                  <option key={z.id} value={z.name}>
                    {z.name} 小区
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Section: 技能标签 (纯标签，不分组) */}
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-800 dark:text-slate-200">
                可胜任技能标签
              </span>
              <span className="text-[11px] text-slate-400">
                已勾选 {skills.length} 项
              </span>
            </div>

            <div className="space-y-3 bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
              <div className="flex flex-wrap gap-1.5">
                {allSkillTags.map((skill, sIdx) => {
                  const isSelected = skills.includes(skill);
                  return (
                    <button
                      key={`${skill}-${sIdx}`}
                      type="button"
                      onClick={() => toggleSkill(skill)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 border ${
                        isSelected
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                      }`}
                    >
                      {isSelected && <Check className="w-3 h-3 text-white" />}
                      <span>{skill}</span>
                    </button>
                  );
                })}
              </div>

              {/* Add Custom Skill Tag Input */}
              <div className="flex items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                <input
                  type="text"
                  value={customTagInput}
                  onChange={(e) => setCustomTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomTag();
                    }
                  }}
                  placeholder="输入新技能标签并回车添加..."
                  className="flex-1 px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                />
                <button
                  type="button"
                  onClick={handleAddCustomTag}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1 shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>添加标签</span>
                </button>
              </div>
            </div>
          </div>

          {/* Section: 请假记录 (Unavailabilities) */}
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-800 dark:text-slate-200">
                不可服侍 / 请假申请
              </span>
              <span className="text-[11px] text-slate-400">
                共 {unavailabilities.length} 条记录
              </span>
            </div>

            {/* Add Leave Row */}
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 p-2.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700">
              <input
                type="date"
                value={newLeaveDate}
                onChange={(e) => setNewLeaveDate(e.target.value)}
                className="px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-bold"
              />
              <input
                type="text"
                value={newLeaveReason}
                onChange={(e) => setNewLeaveReason(e.target.value)}
                placeholder="事由 (出差/探亲/生病等)"
                className="flex-1 px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
              />
              <button
                type="button"
                onClick={handleAddLeave}
                disabled={!newLeaveDate}
                className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white rounded-lg font-bold text-xs shrink-0 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>申请请假</span>
              </button>
            </div>

            {/* Leave list */}
            {unavailabilities.length > 0 && (
              <div className="space-y-1.5 max-h-32 overflow-y-auto">
                {unavailabilities.map((u) => (
                  <div
                    key={u.id}
                    className="p-2 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 rounded-lg flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-rose-800 dark:text-rose-200">
                        {u.date}
                      </span>
                      <span className="text-slate-600 dark:text-slate-300">
                        {u.reason}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveLeave(u.id)}
                      className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors"
                      title="删除此请假"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Active Toggle & Notes */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
              />
              <span className="font-bold text-slate-700 dark:text-slate-300 text-xs">
                处于活跃服侍状态 (若暂停服侍可取消勾选)
              </span>
            </label>
          </div>

          {/* Footer Actions */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl font-semibold transition-colors"
            >
              取消
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-xs transition-colors"
            >
              {initialPersonnel ? '保存修改' : '确认新增'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
