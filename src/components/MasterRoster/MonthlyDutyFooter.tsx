import React, { useState, useRef, useEffect, useMemo } from 'react';
import { 
  Edit3, 
  Check, 
  Wine, 
  Users, 
  Plus,
  X,
  Search,
  ChevronDown,
  Info
} from 'lucide-react';
import { MonthlyDutyFooterConfig, Personnel } from '../../types/roster';

interface MonthlyDutyFooterProps {
  selectedMonth: string; // e.g. "2026-08"
  config: MonthlyDutyFooterConfig;
  onUpdateConfig: (newConfig: MonthlyDutyFooterConfig) => void;
  personnelList: Personnel[];
  readOnly?: boolean;
}

interface ServantSelectorProps {
  label: string;
  value: string;
  onChange: (newVal: string) => void;
  personnelList: Personnel[];
  recommendedSkill?: string;
  isSingleSelect?: boolean;
  placeholder?: string;
  badgeColorClass?: string;
  readOnly?: boolean;
}

const ServantSelector: React.FC<ServantSelectorProps> = ({
  label,
  value,
  onChange,
  personnelList,
  recommendedSkill,
  isSingleSelect = false,
  placeholder = '点击选择服侍人员...',
  badgeColorClass = 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
  readOnly = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [customInput, setCustomInput] = useState('');
  const popoverRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Parse currently selected names array
  const currentNames = useMemo(() => {
    if (!value || !value.trim()) return [];
    return value
      .split(/[,，+、/&]+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }, [value]);

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node) &&
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
        setSearchTerm('');
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Filter candidates
  const filteredPersonnel = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return (personnelList || [])
      .filter((p) => p && p.active && p.id)
      .filter((p) => {
        if (!term) return true;
        const matchName = (p.name || '').toLowerCase().includes(term);
        const matchEn = (p.englishName || '').toLowerCase().includes(term);
        const matchZone = (p.zone || '').toLowerCase().includes(term);
        const matchSkill = (p.skills || []).some((s) => (s || '').toLowerCase().includes(term));
        return matchName || matchEn || matchZone || matchSkill;
      })
      .sort((a, b) => {
        if (recommendedSkill) {
          const aHas = (a.skills || []).some((s) => s.includes(recommendedSkill));
          const bHas = (b.skills || []).some((s) => s.includes(recommendedSkill));
          if (aHas && !bHas) return -1;
          if (!aHas && bHas) return 1;
        }
        return a.name.localeCompare(b.name, 'zh-CN');
      });
  }, [personnelList, searchTerm, recommendedSkill]);

  const handleTogglePerson = (person: Personnel) => {
    if (isSingleSelect) {
      onChange(person.name);
      setIsOpen(false);
      return;
    }

    const exists = currentNames.includes(person.name);
    let updated: string[];
    if (exists) {
      updated = currentNames.filter((n) => n !== person.name);
    } else {
      updated = [...currentNames, person.name];
    }
    onChange(updated.join('，'));
  };

  const handleRemoveName = (nameToRemove: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = currentNames.filter((n) => n !== nameToRemove);
    onChange(updated.join('，'));
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customInput.trim()) return;
    if (isSingleSelect) {
      onChange(customInput.trim());
    } else {
      const updated = [...currentNames, customInput.trim()];
      onChange(updated.join('，'));
    }
    setCustomInput('');
  };

  const handleClearAll = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange('');
  };

  if (readOnly) {
    return (
      <div className="min-h-[38px] p-1.5 px-2.5 bg-transparent rounded-lg flex items-center gap-2 flex-wrap">
        {currentNames.length > 0 ? (
          currentNames.map((name) => {
            const matched = personnelList.find((p) => p.name === name || p.englishName === name);
            return (
              <span
                key={name}
                className="inline-flex items-center gap-1 text-xs font-bold text-slate-800 dark:text-slate-100"
              >
                <span>{name}</span>
                {matched?.zone && (
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 font-normal">
                    ({matched.zone})
                  </span>
                )}
              </span>
            );
          })
        ) : (
          <span className="text-slate-400 dark:text-slate-500 text-xs font-normal">未指定</span>
        )}
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative w-full">
      {/* Display Box */}
      <div
        onClick={() => setIsOpen(!isOpen)}
        className="min-h-[38px] p-1.5 px-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500 rounded-lg cursor-pointer transition-all flex items-center justify-between gap-2 shadow-2xs group"
      >
        <div className="flex flex-wrap items-center gap-1.5 flex-1 min-w-0">
          {currentNames.length > 0 ? (
            currentNames.map((name) => {
              const matched = personnelList.find((p) => p.name === name || p.englishName === name);
              return (
                <span
                  key={name}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-bold border transition-transform ${badgeColorClass}`}
                >
                  {matched?.avatarColor && (
                    <span
                      className={`w-3.5 h-3.5 rounded-full text-[8px] flex items-center justify-center text-white font-bold shrink-0 ${matched.avatarColor}`}
                    >
                      {name.slice(0, 1)}
                    </span>
                  )}
                  <span>{name}</span>
                  {matched?.zone && (
                    <span className="text-[10px] opacity-70 font-normal">
                      ({matched.zone})
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={(e) => handleRemoveName(name, e)}
                    className="hover:text-rose-500 p-0.5 rounded transition-colors"
                    title={`移除 ${name}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              );
            })
          ) : (
            <span className="text-slate-400 dark:text-slate-500 text-xs flex items-center gap-1">
              <Plus className="w-3.5 h-3.5" />
              <span>{placeholder}</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {currentNames.length > 0 && (
            <button
              type="button"
              onClick={handleClearAll}
              className="p-1 text-slate-400 hover:text-rose-500 rounded transition-colors opacity-0 group-hover:opacity-100"
              title="清空已选人员"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </div>
      </div>

      {/* Popover Selection Drawer / Dropdown */}
      {isOpen && (
        <div
          ref={popoverRef}
          className="absolute left-0 top-full mt-1.5 w-full sm:w-96 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-100 text-slate-800 dark:text-slate-100"
        >
          {/* Header */}
          <div className="p-3 bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-xs text-slate-800 dark:text-white">
                  {isSingleSelect ? `选择【${label}】联络人` : `选择【${label}】服侍人员`}
                </span>
                {recommendedSkill && (
                  <span className="text-[10px] bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 px-1.5 py-0.2 rounded font-semibold">
                    推荐: {recommendedSkill}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white p-1 rounded-md"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="搜索服侍人员姓名、小区或技能标签..."
                autoFocus
                className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Personnel Candidate List */}
          <div className="max-h-56 overflow-y-auto p-2 space-y-1">
            {filteredPersonnel.length === 0 ? (
              <div className="p-4 text-center text-slate-400 text-xs">
                未找到匹配的服侍人员
              </div>
            ) : (
              filteredPersonnel.map((person) => {
                const isSelected = currentNames.includes(person.name);

                return (
                  <button
                    key={person.id}
                    type="button"
                    onClick={() => handleTogglePerson(person)}
                    className={`w-full p-2 rounded-lg text-left flex items-center justify-between gap-2 transition-all border ${
                      isSelected
                        ? 'bg-indigo-50 dark:bg-indigo-950/80 border-indigo-300 dark:border-indigo-600 text-indigo-900 dark:text-white font-bold shadow-2xs'
                        : 'bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border-slate-200/80 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-white text-[10px] font-bold shrink-0 ${
                          person.avatarColor || 'bg-indigo-600'
                        }`}
                      >
                        {person.name.slice(0, 1)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-xs truncate">{person.name}</span>
                          {person.englishName && (
                            <span className="text-[10px] text-slate-400 font-normal truncate">
                              ({person.englishName})
                            </span>
                          )}
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium shrink-0">
                            [{person.zone}]
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">
                          {(person.skills || []).join('、') || '服侍人员'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {isSelected ? (
                        <div className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center">
                          <Check className="w-3 h-3" />
                        </div>
                      ) : (
                        <div className="w-5 h-5 rounded-full border border-slate-300 dark:border-slate-600" />
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Quick Custom Input */}
          <form
            onSubmit={handleAddCustom}
            className="p-2 bg-slate-50 dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 flex items-center gap-1.5"
          >
            <input
              type="text"
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              placeholder="添加特邀/外请人员姓名..."
              className="flex-1 px-2.5 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={!customInput.trim()}
              className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white rounded-lg text-xs font-bold shrink-0 transition-colors"
            >
              填入
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export const MonthlyDutyFooter: React.FC<MonthlyDutyFooterProps> = ({
  selectedMonth,
  config,
  onUpdateConfig,
  personnelList,
  readOnly = false,
}) => {
  const [isEditingLegends, setIsEditingLegends] = useState(false);

  // Local state for legends
  const [doorKeeperLegend, setDoorKeeperLegend] = useState(
    config.doorKeeperLegend || '负责星期三和星期日开门'
  );
  const [musicDirectorLegend, setMusicDirectorLegend] = useState(
    config.musicDirectorLegend || '🎵音乐总监 (MD)：负责主日及聚会敬拜乐团统筹与音律指导'
  );

  useEffect(() => {
    if (config.doorKeeperLegend !== undefined) {
      setDoorKeeperLegend(config.doorKeeperLegend || '负责星期三和星期日开门');
    }
    if (config.musicDirectorLegend !== undefined) {
      setMusicDirectorLegend(config.musicDirectorLegend || '🎵音乐总监 (MD)：负责主日及聚会敬拜乐团统筹与音律指导');
    }
  }, [config.doorKeeperLegend, config.musicDirectorLegend, selectedMonth]);

  const handleUpdateField = (
    field: keyof MonthlyDutyFooterConfig | 'youth1_servants' | 'youth1_contact' | 'youth2_servants' | 'youth2_contact',
    value: string
  ) => {
    const todayStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    let updated: MonthlyDutyFooterConfig = {
      ...config,
      monthKey: selectedMonth,
      doorKeeperLegend: doorKeeperLegend.trim(),
      musicDirectorLegend: musicDirectorLegend.trim(),
      updatedAt: `Updated_${todayStr}`,
    };

    if (field === 'communionInCharge') {
      updated.communionInCharge = value;
    } else if (field === 'communionDeacons') {
      updated.communionDeacons = value;
    } else if (field === 'youth1_servants') {
      updated.youth1 = {
        ...updated.youth1,
        servants: value,
        contact: updated.youth1?.contact || '',
      };
    } else if (field === 'youth1_contact') {
      updated.youth1 = {
        ...updated.youth1,
        servants: updated.youth1?.servants || '',
        contact: value,
      };
    } else if (field === 'youth2_servants') {
      updated.youth2 = {
        ...updated.youth2,
        servants: value,
        contact: updated.youth2?.contact || '',
      };
    } else if (field === 'youth2_contact') {
      updated.youth2 = {
        ...updated.youth2,
        servants: updated.youth2?.servants || '',
        contact: value,
      };
    }

    onUpdateConfig(updated);
  };

  const handleSaveLegends = (e: React.FormEvent) => {
    e.preventDefault();
    const todayStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    onUpdateConfig({
      ...config,
      monthKey: selectedMonth,
      doorKeeperLegend: doorKeeperLegend.trim(),
      musicDirectorLegend: musicDirectorLegend.trim(),
      updatedAt: `Updated_${todayStr}`,
    });
    setIsEditingLegends(false);
  };

  return (
    <div className="mt-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm transition-colors select-text">
      {/* Top title row */}
      <div className="flex items-center justify-between flex-wrap gap-2 border-b border-slate-100 dark:border-slate-800 pb-3 mb-3">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 shrink-0" />
          <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
            附录
          </h4>
        </div>

        {/* Legend Edit Trigger (Admin Only) */}
        {!readOnly && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsEditingLegends(!isEditingLegends)}
              className="px-2.5 py-1 text-xs text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 rounded-md font-semibold flex items-center gap-1 transition-colors border border-indigo-200 dark:border-indigo-900/60"
            >
              <Edit3 className="w-3 h-3" />
              <span>{isEditingLegends ? '收起说明编辑' : '编辑附录说明'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Inline Legend Editor for Admins */}
      {isEditingLegends && !readOnly && (
        <form
          onSubmit={handleSaveLegends}
          className="mb-4 p-3 bg-indigo-50/60 dark:bg-indigo-950/30 rounded-xl border border-indigo-100 dark:border-indigo-900/40 space-y-2.5 text-xs animate-in fade-in duration-150"
        >
          <div className="font-bold text-indigo-900 dark:text-indigo-200 flex items-center gap-1">
            <Info className="w-3.5 h-3.5" />
            <span>自定义附录特别责任说明</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                🔑 开门负责人说明
              </label>
              <input
                type="text"
                value={doorKeeperLegend}
                onChange={(e) => setDoorKeeperLegend(e.target.value)}
                placeholder="例如：负责星期三和星期日开门"
                className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                🎵 音乐总监 (MD) 说明
              </label>
              <input
                type="text"
                value={musicDirectorLegend}
                onChange={(e) => setMusicDirectorLegend(e.target.value)}
                placeholder="例如：负责主日及聚会敬拜乐团统筹与音律指导"
                className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setIsEditingLegends(false)}
              className="px-3 py-1 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 text-slate-700 dark:text-slate-200 rounded-lg font-bold"
            >
              取消
            </button>
            <button
              type="submit"
              className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold shadow-xs"
            >
              保存说明
            </button>
          </div>
        </form>
      )}

      {/* Main Pickers & Duty Rows */}
      <div className="space-y-3 text-xs">
        {/* Row 1: 负责圣餐 与 圣餐司事 并排一个 Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {/* 负责圣餐 */}
          <div className="flex flex-col justify-between bg-blue-50/70 dark:bg-blue-950/20 p-2.5 rounded-xl border border-blue-200 dark:border-blue-900/50 space-y-1.5">
            <div className="flex items-center gap-1.5 font-bold text-blue-800 dark:text-blue-200">
              <Wine className="w-4 h-4 text-blue-600 shrink-0" />
              <span>负责圣餐 (Communion in Charge)：</span>
            </div>
            <div>
              <ServantSelector
                label="圣餐负责人"
                value={config.communionInCharge || ''}
                onChange={(val) => handleUpdateField('communionInCharge', val)}
                personnelList={personnelList}
                recommendedSkill="圣餐负责人"
                placeholder="选择圣餐负责人..."
                badgeColorClass="bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-950 dark:text-blue-200 dark:border-blue-700"
                readOnly={readOnly}
              />
            </div>
          </div>

          {/* 圣餐司事 */}
          <div className="flex flex-col justify-between bg-emerald-50/70 dark:bg-emerald-950/20 p-2.5 rounded-xl border border-emerald-200 dark:border-emerald-900/50 space-y-1.5">
            <div className="flex items-center gap-1.5 font-bold text-emerald-800 dark:text-emerald-200">
              <Users className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>圣餐司事 (Communion Deacons)：</span>
            </div>
            <div>
              <ServantSelector
                label="圣餐司事"
                value={config.communionDeacons || ''}
                onChange={(val) => handleUpdateField('communionDeacons', val)}
                personnelList={personnelList}
                recommendedSkill="圣餐司事"
                placeholder="选择圣餐司事..."
                badgeColorClass="bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-200 dark:border-emerald-700"
                readOnly={readOnly}
              />
            </div>
          </div>
        </div>

        {/* Row 2: Youth 1 服侍人员 与 Youth 2 服侍人员 并排一个 Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {/* Youth 1 服侍人员 */}
          <div className="flex flex-col justify-between bg-amber-50/60 dark:bg-amber-950/20 p-2.5 rounded-xl border border-amber-200/80 dark:border-amber-900/50 space-y-1.5">
            <div className="flex items-center gap-1.5 font-bold text-amber-800 dark:text-amber-300">
              <Users className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Youth 1 服侍团队：</span>
            </div>
            
            <div className="space-y-1.5">
              <div>
                <div className="text-[11px] font-bold text-amber-900/80 dark:text-amber-200/80 mb-0.5">
                  服侍同工：
                </div>
                <ServantSelector
                  label="Youth 1 服侍人员"
                  value={config.youth1?.servants || ''}
                  onChange={(val) => handleUpdateField('youth1_servants', val)}
                  personnelList={personnelList}
                  placeholder="点击选择 Youth 1 服侍同工..."
                  badgeColorClass="bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950 dark:text-amber-200 dark:border-amber-700"
                  readOnly={readOnly}
                />
              </div>

              <div>
                <div className="text-[11px] font-bold text-amber-900/80 dark:text-amber-200/80 mb-0.5">
                  负责联络人：
                </div>
                <ServantSelector
                  label="Youth 1 联络人"
                  value={config.youth1?.contact || ''}
                  onChange={(val) => handleUpdateField('youth1_contact', val)}
                  personnelList={personnelList}
                  isSingleSelect={true}
                  placeholder="选择 Youth 1 联络人..."
                  badgeColorClass="bg-amber-200 text-amber-950 border-amber-400 dark:bg-amber-900 dark:text-amber-100 dark:border-amber-600"
                  readOnly={readOnly}
                />
              </div>
            </div>
          </div>

          {/* Youth 2 服侍人员 */}
          <div className="flex flex-col justify-between bg-amber-50/60 dark:bg-amber-950/20 p-2.5 rounded-xl border border-amber-200/80 dark:border-amber-900/50 space-y-1.5">
            <div className="flex items-center gap-1.5 font-bold text-amber-800 dark:text-amber-300">
              <Users className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Youth 2 服侍团队：</span>
            </div>
            
            <div className="space-y-1.5">
              <div>
                <div className="text-[11px] font-bold text-amber-900/80 dark:text-amber-200/80 mb-0.5">
                  服侍同工：
                </div>
                <ServantSelector
                  label="Youth 2 服侍人员"
                  value={config.youth2?.servants || ''}
                  onChange={(val) => handleUpdateField('youth2_servants', val)}
                  personnelList={personnelList}
                  placeholder="点击选择 Youth 2 服侍同工..."
                  badgeColorClass="bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950 dark:text-amber-200 dark:border-amber-700"
                  readOnly={readOnly}
                />
              </div>

              <div>
                <div className="text-[11px] font-bold text-amber-900/80 dark:text-amber-200/80 mb-0.5">
                  负责联络人：
                </div>
                <ServantSelector
                  label="Youth 2 联络人"
                  value={config.youth2?.contact || ''}
                  onChange={(val) => handleUpdateField('youth2_contact', val)}
                  personnelList={personnelList}
                  isSingleSelect={true}
                  placeholder="选择 Youth 2 联络人..."
                  badgeColorClass="bg-amber-200 text-amber-950 border-amber-400 dark:bg-amber-900 dark:text-amber-100 dark:border-amber-600"
                  readOnly={readOnly}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Legend Explanations (开门钥匙、音乐总监MD) */}
        <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 flex items-center gap-2.5">
            <span className="text-lg shrink-0">🔑</span>
            <div>
              <span className="font-bold text-amber-600 dark:text-amber-400 block">开门负责人</span>
              <span className="text-slate-600 dark:text-slate-400">{doorKeeperLegend}</span>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 flex items-center gap-2.5">
            <span className="text-lg shrink-0 text-cyan-500">🎵</span>
            <div>
              <span className="font-bold text-cyan-600 dark:text-cyan-400 block">音乐总监 (MD)</span>
              <span className="text-slate-600 dark:text-slate-400">{musicDirectorLegend}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
