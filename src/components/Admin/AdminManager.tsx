import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  Tag, 
  Plus, 
  Trash2, 
  Edit2, 
  Check, 
  X, 
  RotateCcw, 
  ShieldCheck, 
  Download, 
  Upload, 
  Palette, 
  Calendar, 
  Lock, 
  Unlock, 
  KeyRound, 
  Sliders, 
  Save, 
  CheckCircle2, 
  Undo2,
  Image as ImageIcon,
  Sparkles,
  AlertCircle,
  Brush,
  FileText
} from 'lucide-react';
import { 
  ColumnTitlesConfig,
  MonthlyDutyFooterConfig,
  Personnel, 
  RosterTheme, 
  ServiceEvent, 
  ServiceTypeOption, 
  SkillCategory, 
  ZoneOption 
} from '../../types/roster';
import { 
  DEFAULT_COLUMN_TITLES,
  DEFAULT_SERVICE_TYPES, 
  DEFAULT_SKILL_CATEGORIES, 
  DEFAULT_THEME, 
  DEFAULT_CUSTOM_ROLE_NAMES, 
  PRESET_THEMES 
} from '../../data/initialData';
import { KG112Logo } from '../KG112Logo';

interface AdminManagerProps {
  zones: ZoneOption[];
  onUpdateZones: (zones: ZoneOption[]) => void;
  onRenameZone?: (oldName: string, newName: string) => void;
  skillCategories: SkillCategory[];
  onUpdateSkillCategories: (categories: SkillCategory[]) => void;
  personnelList: Personnel[];
  onUpdatePersonnelList?: (list: Personnel[]) => void;
  events: ServiceEvent[];
  onUpdateEvents?: (events: ServiceEvent[]) => void;
  theme?: RosterTheme;
  onUpdateTheme?: (theme: RosterTheme) => void;
  columnTitles?: ColumnTitlesConfig;
  onUpdateColumnTitles?: (titles: ColumnTitlesConfig) => void;
  customRoleNames?: Record<string, string>;
  onUpdateCustomRoleNames?: (names: Record<string, string>) => void;
  serviceTypes?: ServiceTypeOption[];
  onUpdateServiceTypes?: (types: ServiceTypeOption[]) => void;
  monthlyDutyConfigs?: Record<string, MonthlyDutyFooterConfig>;
  onUpdateMonthlyDutyConfig?: (monthKey: string, newConfig: MonthlyDutyFooterConfig) => void;
  defaultDutyLegends?: { doorKeeperLegend: string; musicDirectorLegend: string };
  onUpdateGlobalDutyLegends?: (doorKeeperLegend: string, musicDirectorLegend: string) => void;
  colorMode?: 'light' | 'dark';
  onToggleColorMode?: (mode: 'light' | 'dark') => void;
  isUnlocked: boolean;
  onRequireAuth: (action: () => void, title?: string) => void;
  adminPasscode: string;
  onUpdateAdminPasscode: (newPass: string) => void;
  onLock: () => void;
}

// 8 standard color palette variations available for column customizers
const COLOR_VARIATION_PALETTES = [
  { name: '经典碳灰', headerBg: '#334155', rowBg: '#f8fafc', border: '#cbd5e1', text: '#0f172a' },
  { name: '深海湛蓝', headerBg: '#1e3a8a', rowBg: '#eff6ff', border: '#bfdbfe', text: '#1e3a8a' },
  { name: '翡翠葱绿', headerBg: '#047857', rowBg: '#ecfdf5', border: '#a7f3d0', text: '#064e3b' },
  { name: '湖泊青碧', headerBg: '#0891b2', rowBg: '#ecfeff', border: '#a5f3fc', text: '#164e63' },
  { name: '紫晶尊贵', headerBg: '#7c3aed', rowBg: '#faf5ff', border: '#ddd6fe', text: '#4c1d95' },
  { name: '琥珀暖阳', headerBg: '#d97706', rowBg: '#fffbeb', border: '#fde68a', text: '#78350f' },
  { name: '热情暖橙', headerBg: '#ea580c', rowBg: '#fff7ed', border: '#fed7aa', text: '#7c2d12' },
  { name: '玫瑰绯红', headerBg: '#e11d48', rowBg: '#fff1f2', border: '#fecdd3', text: '#881337' },
];

export const AdminManager: React.FC<AdminManagerProps> = ({
  zones,
  onUpdateZones,
  onRenameZone,
  skillCategories,
  onUpdateSkillCategories,
  personnelList,
  onUpdatePersonnelList,
  events,
  onUpdateEvents,
  theme = DEFAULT_THEME,
  onUpdateTheme,
  columnTitles = DEFAULT_COLUMN_TITLES,
  onUpdateColumnTitles,
  customRoleNames = DEFAULT_CUSTOM_ROLE_NAMES,
  onUpdateCustomRoleNames,
  serviceTypes = DEFAULT_SERVICE_TYPES,
  onUpdateServiceTypes,
  monthlyDutyConfigs,
  onUpdateMonthlyDutyConfig,
  defaultDutyLegends,
  onUpdateGlobalDutyLegends,
  colorMode = 'light',
  onToggleColorMode,
  isUnlocked,
  onRequireAuth,
  adminPasscode,
  onUpdateAdminPasscode,
  onLock,
}) => {
  const [activeTab, setActiveTab] = useState<'theme' | 'serviceTypes' | 'zones' | 'skills' | 'dutyLegends' | 'logo' | 'security' | 'backup'>('theme');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Undo History Buffers
  const [deletedZoneUndo, setDeletedZoneUndo] = useState<ZoneOption | null>(null);
  const [deletedServiceTypeUndo, setDeletedServiceTypeUndo] = useState<ServiceTypeOption | null>(null);
  const [deletedSkillUndo, setDeletedSkillUndo] = useState<{ skill: string; affectedPersonIds: string[] } | null>(null);

  // Skill Deletion Confirmation Modal State
  const [skillPendingDelete, setSkillPendingDelete] = useState<{ name: string; affectedPersonnel: Personnel[] } | null>(null);

  // Security passcode edit state
  const [oldPasscode, setOldPasscode] = useState('');
  const [newPasscode, setNewPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');

  // Theme state
  const [currentTheme, setCurrentTheme] = useState<RosterTheme>(theme);
  const [selectedColumnKey, setSelectedColumnKey] = useState<keyof RosterTheme['columns']>('speaker');

  // Service Types edit state
  const [isAddingServiceType, setIsAddingServiceType] = useState(false);
  const [editingServiceTypeId, setEditingServiceTypeId] = useState<string | null>(null);
  const [serviceTypeName, setServiceTypeName] = useState('');
  const [serviceTypeTime, setServiceTypeTime] = useState('10:00 - 12:00');
  const [serviceTypeDesc, setServiceTypeDesc] = useState('');

  // Zone edit state
  const [isAddingZone, setIsAddingZone] = useState(false);
  const [editingZoneId, setEditingZoneId] = useState<string | null>(null);
  const [zoneName, setZoneName] = useState('');
  const [zoneLeader, setZoneLeader] = useState('');
  const [zoneDesc, setZoneDesc] = useState('');

  // Skill flat tag edit state
  const [isAddingSkillTag, setIsAddingSkillTag] = useState(false);
  const [newSkillTagInput, setNewSkillTagInput] = useState('');
  const [editingSkillTag, setEditingSkillTag] = useState<string | null>(null);
  const [editingSkillTagNewName, setEditingSkillTagNewName] = useState('');

  // Duty Legends State (开门负责人 & 音乐总监 图例说明)
  const [adminDoorKeeperLegend, setAdminDoorKeeperLegend] = useState(
    defaultDutyLegends?.doorKeeperLegend || '负责星期三和星期日开门'
  );
  const [adminMusicDirectorLegend, setAdminMusicDirectorLegend] = useState(
    defaultDutyLegends?.musicDirectorLegend || '音乐总监 (MD)：负责主日及聚会敬拜乐团统筹与音律指导'
  );

  useEffect(() => {
    if (defaultDutyLegends?.doorKeeperLegend) {
      setAdminDoorKeeperLegend(defaultDutyLegends.doorKeeperLegend);
    }
    if (defaultDutyLegends?.musicDirectorLegend) {
      setAdminMusicDirectorLegend(defaultDutyLegends.musicDirectorLegend);
    }
  }, [defaultDutyLegends]);

  const handleSaveDutyLegends = (e: React.FormEvent) => {
    e.preventDefault();
    onRequireAuth(() => {
      if (onUpdateGlobalDutyLegends) {
        onUpdateGlobalDutyLegends(adminDoorKeeperLegend, adminMusicDirectorLegend);
      }
      showToast('🎉 岗位说明配置已成功更新并全局同步至导出事奉表！');
    }, '更新岗位图例说明');
  };

  const handleResetDutyLegends = () => {
    onRequireAuth(() => {
      const defaultDoor = '负责星期三和星期日开门';
      const defaultMusic = '音乐总监 (MD)：负责主日及聚会敬拜乐团统筹与音律指导';
      setAdminDoorKeeperLegend(defaultDoor);
      setAdminMusicDirectorLegend(defaultMusic);
      if (onUpdateGlobalDutyLegends) {
        onUpdateGlobalDutyLegends(defaultDoor, defaultMusic);
      }
      showToast('已恢复系统默认岗位说明！');
    }, '恢复默认岗位说明');
  };

  // Logo Customization State
  const [customLogoUrlInput, setCustomLogoUrlInput] = useState(() => {
    return localStorage.getItem('church_roster_custom_logo') || '';
  });
  const [logoPreview, setLogoPreview] = useState<string | null>(() => {
    return localStorage.getItem('church_roster_custom_logo') || null;
  });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  // --- THEME HANDLERS ---
  const handleApplyPresetTheme = (preset: RosterTheme) => {
    onRequireAuth(() => {
      setCurrentTheme(preset);
      if (onUpdateTheme) {
        onUpdateTheme(preset);
      }
      showToast(`已成功应用配色风格【${preset.name}】！`);
    }, '切换排班表主题配色');
  };

  const handleApplyColorVariationToColumn = (palette: typeof COLOR_VARIATION_PALETTES[0]) => {
    onRequireAuth(() => {
      const updatedColumns = {
        ...currentTheme.columns,
        [selectedColumnKey]: {
          headerBg: palette.headerBg,
          headerText: '#ffffff',
          rowBg: palette.rowBg,
          border: palette.border,
          dropdownBg: '#ffffff',
          textColor: palette.text,
        },
      };
      const newTheme: RosterTheme = {
        ...currentTheme,
        columns: updatedColumns,
      };
      setCurrentTheme(newTheme);
      if (onUpdateTheme) {
        onUpdateTheme(newTheme);
      }
      showToast(`已将【${palette.name}】色系应用至该列！`);
    }, '修改列色系');
  };

  // --- PASSWORD HANDLER ---
  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (oldPasscode !== adminPasscode) {
      alert('当前原密码输入错误！');
      return;
    }
    if (!newPasscode.trim() || newPasscode.length < 4) {
      alert('新密码不能少于 4 个字符！');
      return;
    }
    if (newPasscode !== confirmPasscode) {
      alert('两次输入的新密码不一致！');
      return;
    }

    onUpdateAdminPasscode(newPasscode);
    setOldPasscode('');
    setNewPasscode('');
    setConfirmPasscode('');
    showToast('🎉 管理员密码修改成功！');
  };

  // --- SERVICE TYPES CRUD & UNDO ---
  const handleSaveServiceType = (e: React.FormEvent) => {
    e.preventDefault();
    if (!serviceTypeName.trim()) return;

    onRequireAuth(() => {
      const currentList = serviceTypes || [];
      if (editingServiceTypeId) {
        const updated = currentList.map((t) =>
          t.id === editingServiceTypeId
            ? { ...t, name: serviceTypeName.trim(), defaultTime: serviceTypeTime.trim(), description: serviceTypeDesc.trim() }
            : t
        );
        if (onUpdateServiceTypes) onUpdateServiceTypes(updated);
        showToast(`已更新聚会类型【${serviceTypeName.trim()}】！`);
      } else {
        const newType: ServiceTypeOption = {
          id: `type_${Date.now()}`,
          name: serviceTypeName.trim(),
          defaultTime: serviceTypeTime.trim(),
          badgeColor: 'bg-indigo-600',
          description: serviceTypeDesc.trim(),
        };
        const updated = [...currentList, newType];
        if (onUpdateServiceTypes) onUpdateServiceTypes(updated);
        showToast(`已新增聚会类型【${newType.name}】！`);
      }
      setIsAddingServiceType(false);
      setEditingServiceTypeId(null);
      setServiceTypeName('');
      setServiceTypeTime('10:00 - 12:00');
      setServiceTypeDesc('');
    }, '保存聚会类型');
  };

  const handleDeleteServiceType = (t: ServiceTypeOption) => {
    onRequireAuth(() => {
      const updated = (serviceTypes || []).filter((item) => item.id !== t.id);
      if (onUpdateServiceTypes) onUpdateServiceTypes(updated);
      setDeletedServiceTypeUndo(t);
      showToast(`已删除聚会类型【${t.name}】（可点击撤销）！`);
    }, `删除聚会类型【${t.name}】`);
  };

  const handleUndoDeleteServiceType = () => {
    if (!deletedServiceTypeUndo) return;
    const restored = [...(serviceTypes || []), deletedServiceTypeUndo];
    if (onUpdateServiceTypes) onUpdateServiceTypes(restored);
    setDeletedServiceTypeUndo(null);
    showToast(`已撤销删除，恢复聚会类型【${deletedServiceTypeUndo.name}】！`);
  };

  // --- ZONE MANAGEMENT CRUD & UNDO ---
  const handleSaveZone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!zoneName.trim()) return;

    onRequireAuth(() => {
      if (editingZoneId) {
        const updated = zones.map((z) =>
          z.id === editingZoneId
            ? { ...z, name: zoneName.trim(), leader: zoneLeader.trim() || '未指定', description: zoneDesc.trim() }
            : z
        );
        onUpdateZones(updated);
        showToast(`已更新小区【${zoneName.trim()}】！`);
      } else {
        const newZone: ZoneOption = {
          id: zoneName.trim(),
          name: zoneName.trim(),
          leader: zoneLeader.trim() || '未指定',
          description: zoneDesc.trim(),
        };
        const updated = [...zones, newZone];
        onUpdateZones(updated);
        showToast(`已新增小区【${newZone.name}】！`);
      }
      setIsAddingZone(false);
      setEditingZoneId(null);
      setZoneName('');
      setZoneLeader('');
      setZoneDesc('');
    }, '保存小区');
  };

  const handleDeleteZone = (z: ZoneOption) => {
    onRequireAuth(() => {
      const updated = zones.filter((item) => item.id !== z.id);
      onUpdateZones(updated);
      setDeletedZoneUndo(z);
      showToast(`已删除小区【${z.name}】（可点击撤销）！`);
    }, `删除小区【${z.name}】`);
  };

  const handleUndoDeleteZone = () => {
    if (!deletedZoneUndo) return;
    const restored = [...zones, deletedZoneUndo];
    onUpdateZones(restored);
    setDeletedZoneUndo(null);
    showToast(`已撤销删除，恢复小区【${deletedZoneUndo.name}】！`);
  };

  // --- FLAT SKILL TAGS CRUD & UNDO ---
  const allFlatSkills = React.useMemo(() => {
    const set = new Set<string>();
    (skillCategories || []).forEach((cat) => {
      (cat.skills || []).forEach((s) => {
        if (s && s.trim()) set.add(s.trim());
      });
    });
    return Array.from(set).sort();
  }, [skillCategories]);

  // Skill personnel usage map
  const skillUsageMap = React.useMemo(() => {
    const map: Record<string, { count: number; persons: Personnel[] }> = {};
    allFlatSkills.forEach((s) => {
      map[s] = { count: 0, persons: [] };
    });
    (personnelList || []).forEach((p) => {
      (p.skills || []).forEach((s) => {
        if (!map[s]) {
          map[s] = { count: 0, persons: [] };
        }
        map[s].count++;
        map[s].persons.push(p);
      });
    });
    return map;
  }, [allFlatSkills, personnelList]);

  const handleAddSkillTag = (e: React.FormEvent) => {
    e.preventDefault();
    const tag = newSkillTagInput.trim();
    if (!tag) return;

    onRequireAuth(() => {
      let exists = false;
      const updated = (skillCategories || []).map((cat, idx) => {
        if (cat.skills.includes(tag)) exists = true;
        if (idx === 0) {
          return {
            ...cat,
            skills: Array.from(new Set([...cat.skills, tag])),
          };
        }
        return cat;
      });

      if (!exists) {
        onUpdateSkillCategories(updated);
        showToast(`已新增技能标签【${tag}】！`);
      } else {
        showToast(`技能标签【${tag}】已存在！`);
      }
      setNewSkillTagInput('');
      setIsAddingSkillTag(false);
    }, '新增技能标签');
  };

  const handleRenameSkillTag = (oldSkill: string, newSkill: string) => {
    if (!newSkill.trim() || oldSkill === newSkill.trim()) {
      setEditingSkillTag(null);
      return;
    }
    onRequireAuth(() => {
      const updated = (skillCategories || []).map((cat) => ({
        ...cat,
        skills: cat.skills.map((s) => (s === oldSkill ? newSkill.trim() : s)),
      }));
      onUpdateSkillCategories(updated);

      // Update personnel skills globally
      if (onUpdatePersonnelList && personnelList) {
        const updatedPersonnel = personnelList.map((p) => ({
          ...p,
          skills: (p.skills || []).map((s) => (s === oldSkill ? newSkill.trim() : s)),
        }));
        onUpdatePersonnelList(updatedPersonnel);
      }

      setEditingSkillTag(null);
      showToast(`已将技能【${oldSkill}】重命名为【${newSkill.trim()}】，并同步更新所有服侍人员档案！`);
    }, '重命名技能标签');
  };

  // Open confirmation modal before deletion
  const handleRequestDeleteSkillTag = (skillName: string) => {
    const affected = (personnelList || []).filter((p) => (p.skills || []).includes(skillName));
    setSkillPendingDelete({
      name: skillName,
      affectedPersonnel: affected,
    });
  };

  // Confirm delete handler
  const handleConfirmDeleteSkillTag = () => {
    if (!skillPendingDelete) return;
    const { name, affectedPersonnel } = skillPendingDelete;

    onRequireAuth(() => {
      // 1. Remove from skill categories
      const updatedCategories = (skillCategories || []).map((cat) => ({
        ...cat,
        skills: cat.skills.filter((s) => s !== name),
      }));
      onUpdateSkillCategories(updatedCategories);

      // 2. Remove from all personnel profiles globally
      if (onUpdatePersonnelList && personnelList) {
        const updatedPersonnel = personnelList.map((p) => ({
          ...p,
          skills: (p.skills || []).filter((s) => s !== name),
        }));
        onUpdatePersonnelList(updatedPersonnel);
      }

      // 3. Store undo history
      setDeletedSkillUndo({
        skill: name,
        affectedPersonIds: affectedPersonnel.map((p) => p.id),
      });

      showToast(`已成功删除技能标签【${name}】，并从 ${affectedPersonnel.length} 位服侍人员档案中同步移除！`);
      setSkillPendingDelete(null);
    }, `删除技能标签【${name}】`);
  };

  const handleUndoDeleteSkillTag = () => {
    if (!deletedSkillUndo) return;
    const { skill, affectedPersonIds } = deletedSkillUndo;

    // 1. Restore skill to categories
    const updatedCategories = (skillCategories || []).map((cat, idx) => {
      if (idx === 0) {
        return {
          ...cat,
          skills: Array.from(new Set([...cat.skills, skill])),
        };
      }
      return cat;
    });
    onUpdateSkillCategories(updatedCategories);

    // 2. Restore skill to affected personnel
    if (onUpdatePersonnelList && personnelList && affectedPersonIds) {
      const updatedPersonnel = personnelList.map((p) => {
        if (affectedPersonIds.includes(p.id) && !(p.skills || []).includes(skill)) {
          return {
            ...p,
            skills: [...(p.skills || []), skill],
          };
        }
        return p;
      });
      onUpdatePersonnelList(updatedPersonnel);
    }

    setDeletedSkillUndo(null);
    showToast(`已撤销删除，恢复技能标签【${skill}】及 ${affectedPersonIds.length} 位服侍人员档案！`);
  };

  // --- LOGO MANAGEMENT HANDLERS ---
  const handleSaveLogoUrl = () => {
    const trimmed = customLogoUrlInput.trim();
    if (trimmed) {
      localStorage.setItem('church_roster_custom_logo', trimmed);
      setLogoPreview(trimmed);
      window.dispatchEvent(new Event('storage'));
      showToast('🎉 已成功应用自定义 Logo！');
    } else {
      localStorage.removeItem('church_roster_custom_logo');
      setLogoPreview(null);
      window.dispatchEvent(new Event('storage'));
      showToast('已恢复默认教会 Logo！');
    }
  };

  const handleUploadLogoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      alert('图片大小不能超过 2MB！');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      if (base64) {
        localStorage.setItem('church_roster_custom_logo', base64);
        setCustomLogoUrlInput(base64);
        setLogoPreview(base64);
        window.dispatchEvent(new Event('storage'));
        showToast('🎉 已成功上传并应用教会 Logo！');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleResetLogo = () => {
    localStorage.removeItem('church_roster_custom_logo');
    setCustomLogoUrlInput('');
    setLogoPreview(null);
    window.dispatchEvent(new Event('storage'));
    showToast('已恢复默认教会 Logo！');
  };

  // --- BACKUP & RESTORE HANDLERS ---
  const handleExportBackup = () => {
    const backup = {
      version: '7.0',
      exportedAt: new Date().toISOString(),
      events,
      personnelList,
      zones,
      skillCategories,
      theme: currentTheme,
      columnTitles: DEFAULT_COLUMN_TITLES,
      serviceTypes,
      customLogo: localStorage.getItem('church_roster_custom_logo') || null,
    };

    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `主日事奉全量备份_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('💾 系统全量备份文件已成功导出！');
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    onRequireAuth(() => {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const data = JSON.parse(event.target?.result as string);
          if (data.events && onUpdateEvents) onUpdateEvents(data.events);
          if (data.personnelList && onUpdatePersonnelList) onUpdatePersonnelList(data.personnelList);
          if (data.zones) onUpdateZones(data.zones);
          if (data.skillCategories) onUpdateSkillCategories(data.skillCategories);
          if (data.theme && onUpdateTheme) onUpdateTheme(data.theme);
          if (data.columnTitles && onUpdateColumnTitles) onUpdateColumnTitles(data.columnTitles);
          if (data.serviceTypes && onUpdateServiceTypes) onUpdateServiceTypes(data.serviceTypes);
          if (data.customLogo) {
            localStorage.setItem('church_roster_custom_logo', data.customLogo);
            setCustomLogoUrlInput(data.customLogo);
            setLogoPreview(data.customLogo);
          }
          showToast('🎉 数据恢复成功！');
        } catch (err) {
          alert('备份文件格式不正确，导入失败！');
        }
      };
      reader.readAsText(file);
    }, '恢复备份数据');
  };

  return (
    <div className="flex flex-col h-full bg-slate-100 dark:bg-slate-950 p-2 sm:p-4 space-y-3">
      
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-16 right-6 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-2xl text-xs font-bold animate-in fade-in flex items-center gap-2 border border-slate-700">
          <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 sm:p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-indigo-600 text-white rounded-xl shadow-xs">
            <Sliders className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
              主日事奉 · 系统后台管理
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              配置配色主题、列标题、聚会类型、小区、技能库、Logo 及全量数据备份
            </p>
          </div>
        </div>

        {/* Lock / Unlock status */}
        <div className="flex items-center gap-2">
          {isUnlocked ? (
            <button
              onClick={onLock}
              className="px-3 py-1.5 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 text-emerald-800 dark:text-emerald-200 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-2xs hover:bg-emerald-100"
            >
              <Unlock className="w-3.5 h-3.5 text-emerald-600" />
              <span>已解锁 (点击锁定)</span>
            </button>
          ) : (
            <button
              onClick={() => onRequireAuth(() => {}, '解锁管理权限')}
              className="px-3 py-1.5 bg-amber-50 dark:bg-amber-950/60 border border-amber-300 text-amber-800 dark:text-amber-200 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-2xs hover:bg-amber-100"
            >
              <Lock className="w-3.5 h-3.5 text-amber-600" />
              <span>已锁定 (点击解锁)</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Tabs Workspace */}
      <div className="flex-1 flex flex-col md:flex-row gap-3 overflow-hidden">
        
        {/* Left Side Tab Navigation */}
        <div className="w-full md:w-56 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-2 flex md:flex-col gap-1 overflow-x-auto shrink-0">
          <button
            onClick={() => setActiveTab('theme')}
            className={`w-full px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-2 text-left transition-colors ${
              activeTab === 'theme'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Palette className="w-4 h-4" />
            <span>7款预设配色风格</span>
          </button>

          <button
            onClick={() => setActiveTab('serviceTypes')}
            className={`w-full px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-2 text-left transition-colors ${
              activeTab === 'serviceTypes'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>聚会类型管理</span>
          </button>

          <button
            onClick={() => setActiveTab('zones')}
            className={`w-full px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-2 text-left transition-colors ${
              activeTab === 'zones'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>小区名单管理</span>
          </button>

          <button
            onClick={() => setActiveTab('skills')}
            className={`w-full px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-2 text-left transition-colors ${
              activeTab === 'skills'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Tag className="w-4 h-4" />
            <span>岗位技能库</span>
          </button>

          <button
            onClick={() => setActiveTab('dutyLegends')}
            className={`w-full px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-2 text-left transition-colors ${
              activeTab === 'dutyLegends'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>岗位说明与图例配置</span>
          </button>

          <button
            onClick={() => setActiveTab('logo')}
            className={`w-full px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-2 text-left transition-colors ${
              activeTab === 'logo'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <ImageIcon className="w-4 h-4" />
            <span>教会 Logo 设置</span>
          </button>

          <button
            onClick={() => setActiveTab('security')}
            className={`w-full px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-2 text-left transition-colors ${
              activeTab === 'security'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <KeyRound className="w-4 h-4" />
            <span>管理员密码安全</span>
          </button>

          <button
            onClick={() => setActiveTab('backup')}
            className={`w-full px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-2 text-left transition-colors ${
              activeTab === 'backup'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Download className="w-4 h-4" />
            <span>数据备份与恢复</span>
          </button>
        </div>

        {/* Right Content Panel */}
        <div className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 overflow-y-auto text-xs space-y-4">
          
          {/* TAB 1: 7款配色风格 + 8种色系调色板 */}
          {activeTab === 'theme' && (
            <div className="space-y-6">
              <div>
                <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
                  7 款预设配色风格方案
                </h4>
                <p className="text-xs text-slate-500">
                  点击即可切换整张主日事奉表的表头与行背景颜色，导出图片将自动同步配色。
                </p>
              </div>

              {/* 7 Preset Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {PRESET_THEMES.map((preset) => {
                  const isCurrent = currentTheme.id === preset.id;
                  return (
                    <div
                      key={preset.id}
                      onClick={() => handleApplyPresetTheme(preset)}
                      className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all ${
                        isCurrent
                          ? 'border-indigo-600 bg-indigo-50/40 dark:bg-indigo-950/40 shadow-xs'
                          : 'border-slate-200 dark:border-slate-700 hover:border-slate-400 bg-white dark:bg-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-extrabold text-slate-900 dark:text-white">
                          {preset.name}
                        </span>
                        {isCurrent && (
                          <span className="px-2 py-0.5 bg-indigo-600 text-white rounded text-[10px] font-bold">
                            当前生效
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 mb-2.5">
                        {preset.description}
                      </p>

                      {/* Preview Color Swatches */}
                      <div className="flex items-center gap-1 h-6 rounded-lg overflow-hidden border border-slate-300 dark:border-slate-600 p-0.5">
                        <div className="flex-1 h-full rounded" style={{ backgroundColor: preset.columns.speaker.headerBg }} />
                        <div className="flex-1 h-full rounded" style={{ backgroundColor: preset.columns.chairman.headerBg }} />
                        <div className="flex-1 h-full rounded" style={{ backgroundColor: preset.columns.worship.headerBg }} />
                        <div className="flex-1 h-full rounded" style={{ backgroundColor: preset.columns.paLighting.headerBg }} />
                        <div className="flex-1 h-full rounded" style={{ backgroundColor: preset.columns.media.headerBg }} />
                        <div className="flex-1 h-full rounded" style={{ backgroundColor: preset.columns.hospitality.headerBg }} />
                        <div className="flex-1 h-full rounded" style={{ backgroundColor: preset.columns.cleaning.headerBg }} />
                        <div className="flex-1 h-full rounded" style={{ backgroundColor: preset.columns.outreach.headerBg }} />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* 8 Color Variations Customizer */}
              <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h5 className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Brush className="w-3.5 h-3.5 text-indigo-500" />
                      <span>单列 8 种高对比色系调色板</span>
                    </h5>
                    <p className="text-[11px] text-slate-500">
                      选择特定列并赋予 8 款精选色系之一，进行个性化定制
                    </p>
                  </div>

                  {/* Target Column Selector */}
                  <select
                    value={selectedColumnKey}
                    onChange={(e) => setSelectedColumnKey(e.target.value as any)}
                    className="px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-bold text-indigo-600 dark:text-indigo-400 focus:outline-none"
                  >
                    <option value="speaker">讲员列</option>
                    <option value="chairman">主席列</option>
                    <option value="worship">敬拜领诗与乐团列</option>
                    <option value="paLighting">PA / 灯光列</option>
                    <option value="media">媒体影音列</option>
                    <option value="hospitality">签到与招待列</option>
                    <option value="cleaning">清洁列</option>
                    <option value="outreach">安老院外展列</option>
                  </select>
                </div>

                {/* 8 Color Variations Swatches */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                  {COLOR_VARIATION_PALETTES.map((pal, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleApplyColorVariationToColumn(pal)}
                      className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-indigo-400 flex items-center gap-2 text-left transition-all group"
                    >
                      <div className="w-5 h-5 rounded shadow-2xs shrink-0" style={{ backgroundColor: pal.headerBg }} />
                      <span className="font-bold text-[11px] text-slate-700 dark:text-slate-300 group-hover:text-indigo-600">
                        {pal.name}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: 聚会类型 CRUD + Undo */}
          {activeTab === 'serviceTypes' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
                    聚会类型设置与管理
                  </h4>
                  <p className="text-xs text-slate-500">
                    管理主日崇拜、特别聚会、培灵会等聚会类型及其默认时间
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {deletedServiceTypeUndo && (
                    <button
                      onClick={handleUndoDeleteServiceType}
                      className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-lg font-bold flex items-center gap-1 shadow-xs animate-pulse"
                    >
                      <Undo2 className="w-3.5 h-3.5" />
                      <span>撤销删除 ({deletedServiceTypeUndo.name})</span>
                    </button>
                  )}

                  <button
                    onClick={() => {
                      setIsAddingServiceType(true);
                      setEditingServiceTypeId(null);
                      setServiceTypeName('');
                      setServiceTypeTime('10:00 - 12:00');
                      setServiceTypeDesc('');
                    }}
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold flex items-center gap-1 shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>添加聚会类型</span>
                  </button>
                </div>
              </div>

              {/* Add / Edit Form */}
              {isAddingServiceType && (
                <form onSubmit={handleSaveServiceType} className="p-3.5 bg-slate-50 dark:bg-slate-800 rounded-xl border border-indigo-300 space-y-3">
                  <div className="font-bold text-xs text-indigo-700 dark:text-indigo-300">
                    {editingServiceTypeId ? '编辑聚会类型' : '新增聚会类型'}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                        类型名称 (如: 主日崇拜)
                      </label>
                      <input
                        type="text"
                        value={serviceTypeName}
                        onChange={(e) => setServiceTypeName(e.target.value)}
                        placeholder="输入类型名称..."
                        required
                        className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                        默认时间 (如: 10:00 - 12:00)
                      </label>
                      <input
                        type="text"
                        value={serviceTypeTime}
                        onChange={(e) => setServiceTypeTime(e.target.value)}
                        placeholder="10:00 - 12:00"
                        className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-mono"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setIsAddingServiceType(false)}
                      className="px-3 py-1 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-semibold"
                    >
                      取消
                    </button>
                    <button
                      type="submit"
                      className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold text-xs shadow-xs"
                    >
                      {editingServiceTypeId ? '保存修改' : '确认添加'}
                    </button>
                  </div>
                </form>
              )}

              {/* Service Types List */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(serviceTypes || []).map((t) => (
                  <div
                    key={t.id}
                    className="p-3.5 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between"
                  >
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white text-xs">
                        {t.name}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                        默认时间: {t.defaultTime || '10:00 - 12:00'}
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          setEditingServiceTypeId(t.id);
                          setServiceTypeName(t.name);
                          setServiceTypeTime(t.defaultTime || '10:00 - 12:00');
                          setServiceTypeDesc(t.description || '');
                          setIsAddingServiceType(true);
                        }}
                        className="p-1.5 text-slate-400 hover:text-indigo-600 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                        title="编辑聚会类型"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteServiceType(t)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                        title="删除聚会类型"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: 小区管理 CRUD + Undo */}
          {activeTab === 'zones' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
                    小区名单管理
                  </h4>
                  <p className="text-xs text-slate-500">
                    管理团契小区名单，供清洁轮值与安老院服侍分配
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {deletedZoneUndo && (
                    <button
                      onClick={handleUndoDeleteZone}
                      className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-lg font-bold flex items-center gap-1 shadow-xs animate-pulse"
                    >
                      <Undo2 className="w-3.5 h-3.5" />
                      <span>撤销删除 ({deletedZoneUndo.name})</span>
                    </button>
                  )}

                  <button
                    onClick={() => {
                      setIsAddingZone(true);
                      setEditingZoneId(null);
                      setZoneName('');
                      setZoneLeader('');
                      setZoneDesc('');
                    }}
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold flex items-center gap-1 shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>添加小区</span>
                  </button>
                </div>
              </div>

              {isAddingZone && (
                <form onSubmit={handleSaveZone} className="p-3.5 bg-slate-50 dark:bg-slate-800 rounded-xl border border-indigo-300 space-y-3">
                  <div className="font-bold text-xs text-indigo-700 dark:text-indigo-300">
                    {editingZoneId ? '编辑小区' : '新增小区'}
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={zoneName}
                      onChange={(e) => setZoneName(e.target.value)}
                      placeholder="小区名称 (如: P5)"
                      required
                      className="px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
                    />
                    <input
                      type="text"
                      value={zoneLeader}
                      onChange={(e) => setZoneLeader(e.target.value)}
                      placeholder="小区联络人 (选填)"
                      className="px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
                    />
                  </div>
                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setIsAddingZone(false)}
                      className="px-3 py-1 bg-slate-200 dark:bg-slate-700 rounded-lg text-xs font-semibold"
                    >
                      取消
                    </button>
                    <button
                      type="submit"
                      className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold text-xs shadow-xs"
                    >
                      {editingZoneId ? '保存修改' : '确认添加'}
                    </button>
                  </div>
                </form>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {zones.map((z) => (
                  <div
                    key={z.id}
                    className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between"
                  >
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white">
                        {z.name} 小区
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {z.leader || '未指定'}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          setEditingZoneId(z.id);
                          setZoneName(z.name);
                          setZoneLeader(z.leader || '');
                          setZoneDesc(z.description || '');
                          setIsAddingZone(true);
                        }}
                        className="p-1 text-slate-400 hover:text-indigo-600 rounded"
                        title="编辑小区"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteZone(z)}
                        className="p-1 text-slate-400 hover:text-rose-600 rounded"
                        title="删除小区"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: 岗位技能库 (纯标签，不分组) CRUD + 确认弹窗 + Undo */}
          {activeTab === 'skills' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                    <span>岗位技能标签库</span>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                      共 {allFlatSkills.length} 个技能标签
                    </span>
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    全局统一管理：标签修改或删除将即时同步至服侍人员档案及排班筛选
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {deletedSkillUndo && (
                    <button
                      onClick={handleUndoDeleteSkillTag}
                      className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-lg font-bold flex items-center gap-1 shadow-xs animate-pulse text-xs"
                    >
                      <Undo2 className="w-3.5 h-3.5" />
                      <span>撤销删除 ({deletedSkillUndo.skill})</span>
                    </button>
                  )}

                  <button
                    onClick={() => {
                      setIsAddingSkillTag(true);
                      setNewSkillTagInput('');
                    }}
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold flex items-center gap-1 shadow-xs text-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>添加技能标签</span>
                  </button>
                </div>
              </div>

              {isAddingSkillTag && (
                <form onSubmit={handleAddSkillTag} className="flex items-center gap-2 p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border border-indigo-300">
                  <input
                    type="text"
                    value={newSkillTagInput}
                    onChange={(e) => setNewSkillTagInput(e.target.value)}
                    placeholder="输入新技能标签名称 (如: 主席、吉他、贝斯、投影)..."
                    autoFocus
                    required
                    className="flex-1 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-bold"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold text-xs shadow-xs"
                  >
                    确认添加
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsAddingSkillTag(false)}
                    className="px-3 py-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg text-xs font-semibold"
                  >
                    取消
                  </button>
                </form>
              )}

              {/* Flat Skill Tags Display */}
              <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700">
                <div className="flex flex-wrap gap-2.5">
                  {allFlatSkills.map((skillName, idx) => {
                    const isEditing = editingSkillTag === skillName;
                    const usage = skillUsageMap[skillName] || { count: 0, persons: [] };

                    if (isEditing) {
                      return (
                        <div key={`${skillName}-${idx}`} className="flex items-center gap-1 bg-white dark:bg-slate-900 border-2 border-indigo-500 rounded-xl p-1 shadow-xs">
                          <input
                            type="text"
                            value={editingSkillTagNewName}
                            onChange={(e) => setEditingSkillTagNewName(e.target.value)}
                            className="px-2 py-1 text-xs font-bold w-32 bg-transparent focus:outline-none"
                            autoFocus
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleRenameSkillTag(skillName, editingSkillTagNewName);
                              } else if (e.key === 'Escape') {
                                setEditingSkillTag(null);
                              }
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => handleRenameSkillTag(skillName, editingSkillTagNewName)}
                            className="p-1 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950 rounded-lg"
                            title="保存修改"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingSkillTag(null)}
                            className="p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                            title="取消编辑"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={`${skillName}-${idx}`}
                        className="px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 rounded-xl text-slate-800 dark:text-slate-200 font-bold text-xs flex items-center gap-2 shadow-2xs group transition-all"
                      >
                        <span>{skillName}</span>

                        {/* Usage Counter Badge */}
                        <span 
                          className={`text-[10px] px-1.5 py-0.2 rounded-md font-semibold ${
                            usage.count > 0 
                              ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800' 
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-400 border border-slate-200 dark:border-slate-700'
                          }`}
                          title={usage.count > 0 ? `绑定人员: ${usage.persons.map((p) => p.name).join('、')}` : '暂无人员绑定'}
                        >
                          {usage.count} 人
                        </span>

                        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingSkillTag(skillName);
                              setEditingSkillTagNewName(skillName);
                            }}
                            className="text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800 p-1 rounded-md transition-colors"
                            title="重命名标签 (全局同步)"
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRequestDeleteSkillTag(skillName)}
                            className="text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950 p-1 rounded-md transition-colors"
                            title="删除标签 (带确认提示)"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: 教会 Logo 设置 */}
          {activeTab === 'logo' && (
            <div className="space-y-4 max-w-xl">
              <div>
                <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
                  教会 Logo 自定义设置
                </h4>
                <p className="text-xs text-slate-500">
                  支持上传本地 Logo 图片或直接输入图片 URL，导航栏和导出侍奉表图片将即时同步更新。
                </p>
              </div>

              {/* Logo Preview Card */}
              <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="font-bold text-xs text-slate-700 dark:text-slate-300">
                  当前生效 Logo 预览：
                </div>
                <div className="h-20 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 p-3 flex items-center justify-center">
                  <KG112Logo size="lg" customLogoUrl={logoPreview} />
                </div>
              </div>

              {/* Upload Local File */}
              <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2.5">
                <label className="block font-bold text-xs text-slate-700 dark:text-slate-300">
                  方式一：上传本地 Logo 图片 (PNG, JPG, SVG, 最大 2MB)
                </label>
                <input
                  type="file"
                  accept="image/png, image/jpeg, image/svg+xml"
                  onChange={handleUploadLogoFile}
                  className="w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-indigo-600 file:text-white hover:file:bg-indigo-700 cursor-pointer"
                />
              </div>

              {/* Enter Image URL */}
              <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2.5">
                <label className="block font-bold text-xs text-slate-700 dark:text-slate-300">
                  方式二：输入在线 Logo 图片 URL
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="url"
                    value={customLogoUrlInput}
                    onChange={(e) => setCustomLogoUrlInput(e.target.value)}
                    placeholder="https://example.com/church-logo.png"
                    className="flex-1 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-mono focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={handleSaveLogoUrl}
                    className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold text-xs shadow-xs"
                  >
                    应用
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={handleResetLogo}
                className="px-3.5 py-2 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 text-slate-700 dark:text-slate-200 rounded-lg font-bold text-xs transition-colors flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>恢复系统默认 Logo</span>
              </button>
            </div>
          )}

          {/* TAB 6: 岗位说明与图例配置 (开门负责人 & 音乐总监) */}
          {activeTab === 'dutyLegends' && (
            <div className="space-y-5 max-w-2xl">
              <div>
                <h4 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                  <FileText className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <span>特殊岗位图例与说明配置</span>
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  自定义开门负责人与音乐总监的岗位职责说明。修改后将全局同步至主日事奉表底部及分享导出的高清长图图例中。
                </p>
              </div>

              <form onSubmit={handleSaveDutyLegends} className="space-y-4">
                <div className="p-4 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 space-y-4">
                  <div>
                    <label className="block font-bold text-slate-800 dark:text-slate-200 mb-1.5 flex items-center gap-1.5">
                      <span className="text-base">🔑</span>
                      <span>开门负责人 说明文案</span>
                    </label>
                    <input
                      type="text"
                      value={adminDoorKeeperLegend}
                      onChange={(e) => setAdminDoorKeeperLegend(e.target.value)}
                      placeholder="例如：负责星期三和星期日开门"
                      required
                      className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg font-medium text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                      提示：事奉人员标记开门钥匙 🔑 时，事奉表底部将展示此段说明。
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-200 dark:border-slate-700">
                    <label className="block font-bold text-slate-800 dark:text-slate-200 mb-1.5 flex items-center gap-1.5">
                      <span className="text-base">🎵</span>
                      <span>音乐总监 (MD) 说明文案</span>
                    </label>
                    <input
                      type="text"
                      value={adminMusicDirectorLegend}
                      onChange={(e) => setAdminMusicDirectorLegend(e.target.value)}
                      placeholder="例如：音乐总监 (MD)：负责主日及聚会敬拜乐团统筹与音律指导"
                      required
                      className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg font-medium text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                      提示：事奉人员标记音乐总监 🎵 时，事奉表底部将展示此段说明。
                    </p>
                  </div>
                </div>

                {/* Live Preview Box */}
                <div className="p-4 bg-indigo-50/50 dark:bg-indigo-950/20 rounded-xl border border-indigo-200/80 dark:border-indigo-900/40 space-y-2">
                  <div className="font-bold text-indigo-950 dark:text-indigo-200 flex items-center gap-1.5 text-xs">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    <span>导出事奉表底部实时效果预览</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-[11.5px] font-bold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 p-3 border border-slate-300 dark:border-slate-700 rounded-lg shadow-2xs">
                    <div className="flex items-center gap-2">
                      <span className="shrink-0 text-base">🔑</span>
                      <span className="truncate">{adminDoorKeeperLegend || '负责星期三和星期日开门'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="shrink-0 text-base">🎵</span>
                      <span className="truncate">{adminMusicDirectorLegend || '音乐总监 (MD)：负责主日及聚会敬拜乐团统筹与音律指导'}</span>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2.5 pt-1">
                  <button
                    type="submit"
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold text-xs shadow-xs transition-colors flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>保存并同步至所有事奉表</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleResetDutyLegends}
                    className="px-3.5 py-2 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-lg font-bold text-xs transition-colors flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>恢复系统默认说明</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 7: 密码安全 */}
          {activeTab === 'security' && (
            <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
              <div>
                <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
                  修改管理员密码
                </h4>
                <p className="text-xs text-slate-500">
                  用于解锁排班编辑、人员删除及数据重置权限（初始默认：1128）
                </p>
              </div>

              <div className="space-y-2.5">
                <div>
                  <label className="block font-bold mb-1">当前原密码</label>
                  <input
                    type="password"
                    value={oldPasscode}
                    onChange={(e) => setOldPasscode(e.target.value)}
                    required
                    className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg font-mono"
                  />
                </div>

                <div>
                  <label className="block font-bold mb-1">输入新密码</label>
                  <input
                    type="password"
                    value={newPasscode}
                    onChange={(e) => setNewPasscode(e.target.value)}
                    required
                    className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg font-mono"
                  />
                </div>

                <div>
                  <label className="block font-bold mb-1">再次确认新密码</label>
                  <input
                    type="password"
                    value={confirmPasscode}
                    onChange={(e) => setConfirmPasscode(e.target.value)}
                    required
                    className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg font-mono"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold shadow-xs"
              >
                保存新密码
              </button>
            </form>
          )}

          {/* TAB 8: 备份与恢复 */}
          {activeTab === 'backup' && (
            <div className="space-y-4 max-w-lg">
              <div>
                <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
                  系统全量数据备份与恢复
                </h4>
                <p className="text-xs text-slate-500">
                  导出所有排班事件、服侍人员档案及设置，支持在任何设备上导入恢复。
                </p>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
                <button
                  onClick={handleExportBackup}
                  className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold flex items-center justify-center gap-2 shadow-xs"
                >
                  <Download className="w-4 h-4" />
                  <span>导出全量数据备份 (JSON)</span>
                </button>

                <div className="pt-2 border-t border-slate-200 dark:border-slate-700">
                  <label className="block font-bold mb-1.5">从备份文件恢复</label>
                  <input
                    type="file"
                    accept=".json"
                    onChange={handleImportBackup}
                    className="w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                  />
                </div>
              </div>
            </div>
          )}

        </div>
      </div>

      {/* Skill Deletion Confirmation Modal */}
      {skillPendingDelete && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-md w-full overflow-hidden text-slate-900 dark:text-slate-100 animate-in zoom-in-95 duration-150">
            
            {/* Header */}
            <div className="p-4 bg-rose-50 dark:bg-rose-950/40 border-b border-rose-100 dark:border-rose-900/60 flex items-center gap-3">
              <div className="p-2.5 bg-rose-600 text-white rounded-xl shadow-xs shrink-0">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
                  确认删除技能标签【{skillPendingDelete.name}】？
                </h3>
                <p className="text-xs text-rose-700 dark:text-rose-300 font-semibold mt-0.5">
                  此操作将全局同步至所有服侍人员档案
                </p>
              </div>
            </div>

            {/* Body */}
            <div className="p-5 space-y-3.5 text-xs">
              {skillPendingDelete.affectedPersonnel.length > 0 ? (
                <div className="space-y-2">
                  <div className="font-bold text-slate-800 dark:text-slate-200">
                    当前共有 <span className="text-rose-600 font-extrabold">{skillPendingDelete.affectedPersonnel.length}</span> 位服侍人员绑定了此技能：
                  </div>
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 max-h-36 overflow-y-auto flex flex-wrap gap-1.5">
                    {skillPendingDelete.affectedPersonnel.map((p) => (
                      <span
                        key={p.id}
                        className="px-2.5 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 font-bold text-[11px] shadow-2xs"
                      >
                        {p.name} <span className="text-slate-400 font-normal">({p.zone})</span>
                      </span>
                    ))}
                  </div>
                  <p className="text-slate-500 dark:text-slate-400 text-[11px] leading-relaxed pt-1">
                    ⚠️ 确认删除后，此标签将从全局岗位技能库中删除，并同步从上述人员的可胜任技能列表中移除。
                  </p>
                </div>
              ) : (
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                  当前暂无服侍人员绑定此技能标签，确认后将直接从技能标签库中移除。
                </p>
              )}
            </div>

            {/* Actions */}
            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setSkillPendingDelete(null)}
                className="px-4 py-2 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-xl font-bold text-xs transition-colors"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteSkillTag}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-extrabold text-xs shadow-xs transition-colors"
              >
                确认删除并同步更新
              </button>
            </div>

          </div>
        </div>
      )}
    </div>
  );
};
